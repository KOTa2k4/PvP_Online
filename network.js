const net = require("net");
const Lobby = require("./lobby");
const { GameRooms } = require("./gamerooms");
const { KeyPass } = require("./keys");
const { on_login, on_logout } = require("./messages");
const { Player } = require("./player");
const Database = require("./database");

const PORT = 5555;
const SERVER = "127.0.0.1";
const DISCONNECT_MSG = "!DISCONNECT";

class Server {
    constructor() {
        this.server = net.createServer();
        this.lobby = new Lobby();
        this.gamerooms = new GameRooms(this.lobby);
        this.keypass = new KeyPass();
        this.database = new Database();
        this.database.create();

        this.start();
    }

    time() {
        const now = new Date();
        return `[${now.getDate()}/${now.getMonth() + 1} - ${now.toTimeString().split(" ")[0]}]`;
    }

    start() {
        this.server.on("connection", (conn) => {
            const addr = conn.remoteAddress + ":" + conn.remotePort;
            console.log(`${this.time()} [CONNECT] IP CONNECTED = ${addr}`);
            this.player_thread(conn, addr);
        });

        this.server.listen(PORT, SERVER, () => {
            console.log(`${this.time()} [SERVER ON]`);
        });
    }

    player_thread(conn, addr) {
        let player = null;

        conn.on("data", async (buffer) => {
            try {
                const data = this.data_get(buffer);
                console.log(data);

                if (player !== null) {
                    this.keypass.start(this, data, conn, player);
                } else {
                    this.database.account(data, conn, addr, (v) => {
                        if (v[0]) {
                            const [name, nickname, password, access, victory, image] = v[3];
                            player = new Player(name, nickname, access, victory, image, conn, addr);
                        }

                        this.data_send(conn, { "-99": [{ flag: v[1] }, { msg: v[2] }] });
                        this.on_login(player);
                    });
                }
            } catch (err) {
                console.error(err);
                this.on_logout(player);
                conn.destroy();
            }
        });

        conn.on("close", () => {
            this.on_logout(player);
        });

        conn.on("error", (err) => {
            console.error(`${this.time()} [CONN ERROR]`, err);
            this.on_logout(player);
            conn.destroy();
        });
    }

    data_get(buffer) {
        return JSON.parse(buffer.toString());
    }

    data_send(conn, msg) {
        conn.write(JSON.stringify(msg));
    }

    on_login(player) {
        if (player) {
            this.lobby.add(player);
            on_login(player, this.lobby, this.gamerooms);
            console.log(`${this.time()} [CONNECTED][${player.name}] ${player.addr}`);
        }
    }

    on_logout(player) {
        if (player) {
            this.gamerooms.disconnected(player);
            this.lobby.disconnected(player);
            on_logout(player, this.lobby, this.gamerooms);
            console.log(`${this.time()} [DISCONNECTED][${player.name}] ${player.addr}`);
        }
    }
}

new Server();

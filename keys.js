const GameRoom = require("./gameroom");
const { GameRooms } = require("./gamerooms");
const { Player } = require("./player");
const { MESSAGE_ALL } = require("./messages");

class KeyPass {
  constructor() {
    this.gamerooms = null;
    this.lobby = null;
    this.net = null;
    this.data = null;
    this.player = null;
    this.conn = null;
    this.addr = null;
  }

  start(net, data, conn, player) {
    this.player = player;
    this.net = net;
    this.data = data;
    this.conn = conn;
    this.gamerooms = net.gamerooms;
    this.lobby = net.lobby;
    this.run();
  }

  run() {
    console.log(`${this.net.time()} [PLAYER: ${this.player.name}]`, this.data);
    const key = parseInt(Object.keys(this.data)[0]);
    this.get_key(key);
  }

  get_key(key) {
    // STATUS
    if (key === -1000) {
      this.conn.write(JSON.stringify({ [-1000]: "Online" }));
    }

    // LOGOUT
    if (key === -1) {
      this.conn.end();
      this.update_lobby();
    }

    // UPDATE LOBBY
    if (key === 0) {
      this.lobby.send_message_all(this.get_msg(0));
    }

    // SEND MSG ROOM
    if (key === 1) {
      const msg = this.data["1"];
      this.gamerooms.send_all(this.player, this.get_msg(1, { player: this.player.name, msg }));
    }

    // SEND MSG LOBBY
    if (key === 2) {
      const msg = this.data["2"];
      this.lobby.send_message_all(this.get_msg(2, { player: this.player.name, msg }));
      this.update_lobby();
    }

    // CREATE ROOM
    if (key === 3 && this.data["3"][0] === "create") {
      this.gamerooms.create(this.player, this.data["3"][1]);
      this.update_lobby();
    }

    // SELECT CHARACTER
    if (key === 3 && this.data["3"][0] === "character") {
      const character = this.data["3"][1];
      this.gamerooms.set_character(this.player, character);
    }

    // SELECT SPELL
    if (key === 3 && this.data["3"][0] === "spell") {
      const element = this.data["3"][1];
      this.gamerooms.set_element(this.player, element);
    }

    // JOIN ROOM
    if (key === 3 && this.data["3"][0] === "join") {
      const ownerid = this.data["3"][1];
      if (this.gamerooms.join(this.player, ownerid)) {
        this.gamerooms.update(this.player);
      }
      this.update_lobby();
    }

    // REMOVE ROOM
    if (key === 3 && this.data["3"] === "remove") {
      this.gamerooms.close(this.player);
      this.update_lobby();
    }

    // KICK PLAYER
    if (key === 3 && this.data["3"] === "kick") {
      this.gamerooms.kick(this.player);
      this.update_lobby();
    }

    // READY
    if (key === 3 && this.data["3"] === "ready") {
      this.gamerooms.ready(this.player);
    }

    // IN-GAME ACTION
    if (key === 5) {
      console.log("RECEIVED ACTION:", this.data["5"]);
      if (this.data["5"][0] !== null) {
        this.gamerooms.fightaction(this.player, this.data["5"]);
      }
    }
  }

  get_msg(x, extras = {}) {
    const msg = {
      0: {
        0: [
          { players: this.lobby.client_get() },
          { rooms: this.gamerooms.get_rooms() },
          { msg: "ATT!" }
        ]
      },
      1: {
        1: [{ player: extras.player }, extras.msg]
      },
      2: {
        2: [{ player: extras.player }, extras.msg]
      },
      3: {
        3: [{ msg: `'${this.player.name}' created the room` }]
      },
      4: {
        3: [{ msg: "info" }]
      },
      5: {
        3: [{ msg: `'${this.player.name}' joined the room` }]
      },
      6: {
        3: [{ msg: `'${this.player.name}' joined the Lobby!` }]
      }
    };

    return msg[x];
  }

  update_lobby() {
    this.lobby.send_message_all(this.get_msg(0));
  }
}

module.exports = { KeyPass };

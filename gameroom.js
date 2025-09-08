const { BattleRoom } = require("./battleroom");
const { Thread } = require("worker_threads");
const { setTimeout } = require("timers/promises");

class GameRoom {
  constructor(lobby) {
    this.var_disconnected = false;
    this.owner = null;
    this.label = null;
    this.stage = 1;
    this.players = [];
    this.status = [];
    this.lobby = lobby;
    this.max = 2;
    this.time = 20;
    this.time_characters = 10;
    this.time_elements = 10;
    this.battleroom = new BattleRoom();
  }

  reset() {
    this.var_disconnected = false;
    this.status = [];
    this.time = 30;
    this.time_characters = 10;
    this.time_elements = 10;
    this.stage = 1;
  }

  get_owner() {
    return this.owner;
  }

  create(player, string) {
    this.owner = player.name;
    this.label = string;
    this.add(player);
    return this;
  }

  count() {
    return this.players.length;
  }

  ready(player) {
    if (this.status.includes(player)) {
      this.status = this.status.filter(p => p !== player);
      this.send([player], { 3: [{ flag: 31 }, { msg: "UNREADY" }] });
    } else {
      this.status.push(player);
      this.send([player], { 3: [{ flag: 32 }, { msg: "READY" }] });
    }

    this.send(this.players, {
      3: [
        { flag: 50 },
        { msg: "READY FOR ALL" },
        { players: this.players_info() }
      ]
    });

    if (this.status.length === this.max) {
      this.reset();
      this.choose_character();
    }
  }

  async choose_character() {
    this.stage = 2;
    this.send(this.players, {
      3: [
        { flag: 21 },
        { msg: `Choose your character, in ${this.time_characters} seconds.` },
        { timer: this.time_characters }
      ]
    });

    while (this.time_characters >= 0) {
      if (this.var_disconnected) break;
      await setTimeout(1000);
      this.time_characters--;
    }

    if (this.stage === 2) {
      this.choose_elements();
    }
  }

  async choose_elements() {
    this.stage = 3;

    this.send(this.players, {
      3: [
        { flag: 20 },
        { msg: `Choose 2 elements, in ${this.time_elements} seconds.` },
        { timer: this.time_elements }
      ]
    });

    while (this.time_elements >= 0) {
      if (this.var_disconnected) break;
      await setTimeout(1000);
      this.time_elements--;
    }

    for (const player of this.players) {
      if (!player.elements || player.elements.length < 2) {
        player.elements = ["Fire", "Water"];
      }
    }

    if (this.stage === 3) {
      this.start();
    }
  }

  update_player_characters() {
    const msg1 = {
      3: [
        { flag: 60 },
        { msg: "UPDATE IMAGE AND ELEMENTS" },
        {
          image: [this.players[0].character, this.players[1].character]
        },
        {
          elements: [this.players[0].elements, this.players[1].elements]
        }
      ]
    };
    this.players[0].conn.write(JSON.stringify(msg1));

    const msg2 = {
      3: [
        { flag: 60 },
        { msg: "UPDATE IMAGE AND ELEMENTS" },
        {
          image: [this.players[1].character, this.players[0].character]
        },
        {
          elements: [this.players[1].elements, this.players[0].elements]
        }
      ]
    };
    this.players[1].conn.write(JSON.stringify(msg2));
  }

  async start() {
    this.update_player_characters();
    if (!this.var_disconnected) {
      await setTimeout(100);
      this.send(this.players, { 3: [{ flag: 23 }, { msg: "START" }] });
      await setTimeout(100);
      this.send(this.players, { 3: [{ flag: 23 }, { msg: "START" }] });

      this.stage = 4;
      this.battleroom = new BattleRoom();
      this.battleroom.start(this.players, this.owner);
    }

    this.send(this.players, {
      3: [
        { flag: 25 },
        { msg: "BACK TO LOBBY" },
        { players: this.players_info() }
      ]
    });
  }

  add(player) {
    if (this.count() < this.max && !this.players.includes(player)) {
      player.set_game(this);
      this.players.push(player);
      this.lobby.remove(player);
    }
  }

  disconnected(player) {
    this.var_disconnected = true;
    this.players = this.players.filter(p => p !== player);

    if (this.stage === 1) {
      this.close(player);
      for (const p of this.players) {
        this.send([p], { 3: [{ flag: 31 }, { msg: "UNREADY" }] });
      }
    }

    if (this.stage === 2 || this.stage === 3) {
      this.stage = 1;
      this.close(player);
    }

    if (this.stage === 4) {
      this.battleroom.stop();
      this.close(player);
      for (const p of this.players) {
        this.send([p], { 3: [{ flag: 31 }, { msg: "UNREADY" }] });
      }
    }

    this.reset();
    this.battleroom = new BattleRoom();
  }

  players_info() {
    return this.players.map(p => [
      p.name,
      p.score,
      p.picture,
      this.status.includes(p) ? "True" : "False"
    ]);
  }

  close(player) {
    this.status = [];

    if (player.name === this.owner) {
      for (const p of this.players) {
        p.conn.write(
          JSON.stringify({ 3: [{ flag: 4 }, { msg: "BACK TO LOBBY" }] })
        );
        p.set_game(null);
        this.lobby.add(p);
      }
      this.players = [];
    } else {
      for (const p of this.players) {
        if (player.name === p.name) {
          p.conn.write(
            JSON.stringify({ 3: [{ flag: 4 }, { msg: "BACK TO LOBBY" }] })
          );
          p.set_game(null);
          this.lobby.add(p);
        }
      }
      this.players = this.players.filter(p => p.name !== player.name);
      this.update();
    }
  }

  update() {
    for (const player of this.players) {
      const msg =
        player.name === this.owner
          ? {
            3: [
              { flag: 11 },
              { msg: "UPDATE FOR OWNER" },
              { players: this.players_info() }
            ]
          }
          : {
            3: [
              { flag: 10 },
              { msg: "UPDATE FOR GUEST" },
              { players: this.players_info() }
            ]
          };
      player.conn.write(JSON.stringify(msg));
    }
  }

  fightaction(player, action) {
    this.battleroom.fightaction(player, action);
  }

  kick(game) {
    for (const player of game.players) {
      if (player.name !== game.owner) {
        this.close(player);
        break; // chỉ kick 1 người
      }
    }
  }


  send(p, msg) {
    for (const player of p) {
      try {
        player.conn.write(JSON.stringify(msg));
      } catch (err) {
        const time = new Date().toLocaleString();
        console.log(`[${time}][GAME][SEND_MESSAGE] ${err.message}`);
      }
    }
  }

  sendchat(msg) {
    for (const player of this.players) {
      try {
        player.conn.write(JSON.stringify(msg));
      } catch (err) {
        const time = new Date().toLocaleString();
        console.log(`[${time}][GAME][SEND_MESSAGE] ${err.message}`);
      }
    }
  }

  __set_name__(owner, name) {
    this.name = this.owner;
  }

  __eq__(other) {
    if (!(other instanceof GameRoom)) return false;
    return this.owner === other.owner;
  }
}

module.exports = GameRoom;

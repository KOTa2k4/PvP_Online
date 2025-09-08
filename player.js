const net = require("net");

class Player {
  constructor(name, nickname, access, score, picture, conn, addr) {
    this.name = name;
    this.nickname = nickname;
    this.score = score;
    this.access = access;
    this.picture = picture;
    this.conn = conn;
    this.addr = addr;

    this.game = null;
    this.character = "Black";
    this.elements = [];
  }

  character_att() {
    return {
      "Black": { gain: { mana: 30 }, lose: { energy: 70 } },
      "Wizard": { gain: { mana: 30 }, lose: { energy: 70 } },
      "Warlock": { gain: { health: 20 }, lose: { mana: 40, energy: 40 } },
      "Fire Mage": { gain: { mana: 30, energy: 30 }, lose: { health: 10 } },
      "Dark Knight": { gain: { mana: 50 }, lose: { health: 10 } },
      "Priest": { gain: { health: 20 }, lose: { energy: 70 } },
      "Necromancer": { gain: { mana: 40 }, lose: { energy: 50 } }
    };
  }

  get_game() {
    return this.game;
  }

  set_game(game) {
    this.game = game;
  }

  update_score(x) {
    this.score += x;
  }

  get_ip() {
    return this.addr;
  }

  get_name() {
    return this.name;
  }

  set_score(x) {
    this.score = x;
  }

  get_score() {
    return this.score;
  }

  set_conn(conn) {
    this.conn = conn;
  }

  data_send(msg) {
    try {
      this.conn.write(JSON.stringify(msg));
    } catch (e) {
      const time = new Date().toLocaleString();
      console.log(`[${time}] [PLAYER: ${this.name}] SEND ERROR: ${e.message}`);
    }
  }

  toString() {
    return String(this.name);
  }

  toJSON() {
    return String(this.name);
  }
}

module.exports = { Player };

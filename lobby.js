const json = JSON;

class Lobby {
  constructor() {
    this.players = [];
  }

  client_get() {
    const emp = [];
    for (const player of this.players) {
      emp.push([player.nickname, player.score, player.picture]);
    }
    return emp;
  }

  add(player) {
    this.players.push(player);
    // console.log("test added player from lobby");
  }

  disconnected(player) {
    const index = this.players.indexOf(player);
    if (index !== -1) {
      this.players.splice(index, 1);
      // console.log("test removed player from lobby disconnected");
    }
  }

  remove(player) {
    const index = this.players.indexOf(player);
    if (index !== -1) {
      this.players.splice(index, 1);
      // console.log("test removed player from lobby");
    }
  }

  get_players() {
    return this.players;
  }

  count() {
    return this.players.length;
  }

  send_message_all(msg) {
    try {
      for (const player of this.players) {
        player.conn.write(json.stringify(msg));
      }
    } catch (e) {
      const now = new Date();
      const time = `[${now.getDate()}/${now.getMonth() + 1} - ${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}]`;
      console.log(`${time}[LOBBY][SEND_MESSAGE]${e.message}`);
    }
  }
}

module.exports = Lobby;

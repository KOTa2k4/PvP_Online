const GameRoom = require('./gameroom');
const { custom_msg } = require('./messages');

class GameRooms {
  constructor(lobby) {
    this.gamerooms = [];
    this.lobby = lobby;
  }

  create(player, label) {
    const game = new GameRoom(this.lobby).create(player, label);
    if (!this.gamerooms.includes(game)) {
      this.gamerooms.push(game);
      this.send(player, {
        3: [
          { flag: 1 },
          { msg: "ROOM CREATED INFO SENT" },
          { players: [[player.name, player.score, player.picture]] }
        ]
      });
      this.send(player, { 500: [{ msg: "Room created" }] });
      return true;
    } else {
      return false;
    }
  }

  close(player) {
    const game = player.get_game();
    if (this.gamerooms.includes(game)) {
      game.close(player);
      if (game.owner === player.get_name()) {
        this.gamerooms = this.gamerooms.filter(g => g !== game);
      }
    }
  }

  kick(player) {
    console.log(`Kick function được gọi!`);
    const game = player.get_game();
    if (this.gamerooms.includes(game)) {
      game.kick(game);
    }
  }

  ready(player) {
    const game = player.get_game();
    game.ready(player);
  }

  set_character(player, character) {
    player.character = character;
  }

  set_element(player, element) {
    if (player.elements.includes(element)) {
      player.elements = player.elements.filter(e => e !== element);
    } else if (player.elements.length < 2) {
      player.elements.push(element);
    } else if (player.elements.length === 2) {
      player.elements[0] = element;
    }

    this.send(player, {
      3: [
        { flag: "61" },
        { msg: "ELEMENTS" },
        { elements: player.elements }
      ]
    });
  }

  disconnected(player) {
    const game = player.get_game();
    if (this.gamerooms.includes(game)) {
      game.disconnected(player);
      if (game.owner === player.get_name()) {
        this.gamerooms = this.gamerooms.filter(g => g !== game);
      }
    }
  }

  join(player, ownerid) {
    if (this.gamerooms.length >= 1) {
      if (player.get_game() === null || player.get_game() === undefined) {
        const game = this.gamerooms.find(x => x.owner === ownerid);
        if (game) {
          if (game.players.length < game.max) {
            if (this.gamerooms.includes(game)) {
              game.add(player);
              this.send(player, {
                3: [
                  { flag: "7" },
                  { msg: "individual msg!" }
                ]
              });
              return true;
            } else {
              custom_msg(player, "ERROR", "Game Room not found.");
            }
          } else {
            custom_msg(player, "WARNING", "Game Room selected is now full.");
          }
        }
      } else {
        custom_msg(player, "ERROR", "Already in a Game Room.");
      }
    } else {
      custom_msg(player, "ERROR", "No Game Rooms avaliable.");
    }
  }

  fightaction(player, action) {
    const game = player.get_game();
    game.fightaction(player, action);
  }

  send_all(player, msg) {
    const game = player.get_game();
    game.sendchat(msg);
  }

  send(player, msg) {
    try {
      player.conn.write(JSON.stringify(msg));
    } catch (e) {
      console.log(`[GAMEROOMS][SEND] ${e}`);
    }
  }

  get_rooms() {
    return this.gamerooms.map(g => [g.owner, g.label, String(g.count())]);
  }

  update(player) {
    const game = player.get_game();
    game.update();
  }

  count() {
    return this.gamerooms.length;
  }

  print() {
    console.log(`Number of rooms: ${this.count()}`);
  }
}

module.exports = { GameRooms };

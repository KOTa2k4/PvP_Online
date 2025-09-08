const PlayerFighter = require('./playerfighter');
const { Thread } = require('worker_threads'); // Chỉ để giữ giống tên, thực tế dùng `setInterval` thay thế
const { setInterval, clearInterval } = require('timers');

class Fighters {
  constructor(players) {
    this.players = players;
    this.fighters = [];
    this.running = true;
    this.intervalId = null;
  }

  create_fighters() {
    const arr = [];
    for (const player of this.players) {
      const fighter = new PlayerFighter(player);
      arr.push(fighter);
    }
    this.fighters = arr;
  }

  reset() {
    this.send(this.players, {
      5: [{ flag: 21 }, { action: "reset" }]
    });
    for (const fighter of this.fighters) {
      fighter.reset();
    }
  }

  dead() {
    for (const fighter of this.fighters) {
      if (fighter.getHealth() <= 0) {
        this.response(this.players.indexOf(fighter.player), ["death"]);
        return true;
      }
    }
    return false;
  }

  whowon(disconnected) {
    if (disconnected) {
      for (const f of this.fighters) {
        this.send(f.player, {
          5: [{ flag: 22 }, { action: "Disconnected" }]
        });
      }
    } else {
      const t = this.fighters.map(f => f.getHealth());
      const index = t.indexOf(Math.max(...t));
      this.fighters[index].setWin(this.fighters[index].getWin() + 1);

      for (const f of this.fighters) {
        if (this.fighters[index].name === f.name) {
          this.send(f.player, {
            5: [{ flag: 22 }, { action: "won" }]
          });
        } else {
          this.send(f.player, {
            5: [{ flag: 23 }, { action: "lost" }]
          });
        }
      }
    }
  }

  isitfinished() {
    for (const f of this.fighters) {
      if (f.getWin() === 2) return true;
    }
    return false;
  }

  addvictorytoplayer(disconnected) {
    if (!disconnected) {
      for (const f of this.fighters) {
        if (f.getWin() === 2) {
          f.player.set_score(f.player.get_score() + 1);
        }
      }
    }
  }

  start() {
    this.running = true;
    this.intervalId = setInterval(() => this.render(), 1000);
  }

  render() {
    if (!this.running) return;
    for (const f of this.fighters) {
      f.render();
      this.send_info();

      if (f.test) {
        f.test = false;
        this.response(this.players.indexOf(f.player), [["fail", "ShieldBroke", "Shield Broke"]]);
      }
    }
  }

  stop() {
    this.running = false;
    if (this.intervalId) clearInterval(this.intervalId);
  }

  send_info() {
    for (const player of this.players) {
      let f1 = null;
      let f2 = null;

      for (const f of this.fighters) {
        if (f.player === player) {
          f1 = {
            left: [f.name, f.getHealth(), f.getMana(), f.getStamina()]
          };
        } else {
          f2 = {
            right: [f.name, f.getHealth(), f.getMana(), f.getStamina()]
          };
        }
      }

      this.send(player, {
        5: [{ flag: 1 }, { msg: "" }, f1, f2]
      });
    }
  }

  action(index, action) {
    this.fighters[index].action(action);
  }

  response(index, action) {
    for (const player of this.players) {
      const data = {
        5: [
          {
            flag: player === this.players[index] ? 5 : 6
          },
          { action },
          this.info(player)
        ]
      };
      this.send(player, data);
    }
  }

  info(player) {
    let f1 = null;
    let f2 = null;

    for (const f of this.fighters) {
      if (f.player === player) {
        f1 = [f.getHealth(), f.getMana(), f.getStamina()];
      } else {
        f2 = [f.getHealth(), f.getMana(), f.getStamina()];
      }
    }

    return {
      info: f1.concat(f2)
    };
  }

  send(p, msg) {
    try {
      if (Array.isArray(p)) {
        for (const player of p) {
          player.conn.write(JSON.stringify(msg));
        }
      } else {
        p.conn.write(JSON.stringify(msg));
      }
    } catch (e) {
      console.log(`[FIGHTERS][SEND_ERROR]: ${e}`);
    }
  }
}

module.exports = Fighters;

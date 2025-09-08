const Fighters = require('./fighters');
const { setTimeout, setInterval, clearInterval } = require('timers');

class BattleRoom {
  constructor() {
    this.players = [];
    this.fighters = new Fighters(this.players);
    this.owner = null;

    this.round_number = 1;
    this.round_max = 3;
    this.round_timer_between = 2;
    this.round_timer = 120;

    this.cancel = false;
    this.close = false;
    this.disconnected = false;
  }

  async start(players, owner) {
    this.players = players;
    this.owner = owner;
    this.fighters = new Fighters(this.players);
    this.fighters.create_fighters();
    this.fighters.send_info();
    this.fighters.reset();
    await this.repeat();
  }

  async repeat() {
    if (!this.close) {
      this.fighters.reset();
      if (!this.cancel) {
        await this.counter();
      }
      if (this.cancel) {
        this.round_start();
      }
    }
  }

  fightaction(player, action) {
    const index = this.players.indexOf(player);
    this.fighters.action(index, action);
    this.fighters.response(index, action);
  }

  round_start() {
    this.cancel = true;
    this.round_counter();
    this.fighters.start();

    const check = setInterval(() => {
      if (!this.cancel || this.round_timer <= 0 || this.fighters.dead()) {
        this.cancel = false;
        clearInterval(check);
        this.round_end();
      }
    }, 500);
  }

  round_end() {
    this.fighters.stop();
    this.round_number += 1;

    this.fighters.whowon(this.disconnected);

    setTimeout(() => {
      if (this.fighters.isitfinished() || this.disconnected) {
        this.game_finished();
        this.close = true;
      } else {
        this.cancel = false;
        this.repeat();
      }
    }, 2000);
  }

  game_finished() {
    this.fighters.addvictorytoplayer(this.disconnected);

    for (const p of this.players) {
      setTimeout(() => {
        if (p.name === this.owner) {
          this.send(p, { 5: [{ flag: 10 }, { msg: "OWNER" }] });
        } else {
          this.send(p, { 5: [{ flag: 11 }, { msg: "GUEST" }] });
        }
      }, 100);
    }

    this.close_game();
  }

  stop() {
    this.disconnected = true;
    this.cancel = false;
    this.fighters.stop();
    this.close = true;
  }

  close_game() {
    this.players = [];
    this.fighters = [];
    this.cancel = false;
    this.close = false;
  }

  round_counter() {
    let timer = this.round_timer;
    this.send(this.players, {
      5: [{ flag: 18 }, { msg: `${this.round_timer}` }, { round: this.round_number }]
    });

    const countdown = setInterval(() => {
      if (this.disconnected) {
        clearInterval(countdown);
        return;
      }

      if (timer >= 0) {
        timer -= 1;
      } else {
        this.cancel = false;
        clearInterval(countdown);
      }
    }, 1000);
  }

  counter() {
    return new Promise((resolve) => {
      let timer = this.round_timer_between;
      this.send(this.players, {
        5: [{ flag: 17 }, { msg: timer }, { round: this.round_number }]
      });

      const interval = setInterval(() => {
        if (this.disconnected) {
          clearInterval(interval);
          resolve(); // dừng nếu bị disconnect
          return;
        }

        if (timer >= 0) {
          timer -= 1;
        } else {
          this.cancel = true;
          clearInterval(interval);
          resolve(); // xong countdown thì resolve
        }
      }, 1000);
    });
  }


  send(p, msg) {
    try {
      if (!this.disconnected) {
        if (Array.isArray(p)) {
          for (const player of p) {
            player.conn.write(JSON.stringify(msg));
          }
        } else {
          p.conn.write(JSON.stringify(msg));
        }
      }
    } catch (e) {
      console.log(`[BATTLEROOM][SEND_ERROR]`, e);
    }
  }
}

module.exports = { BattleRoom };

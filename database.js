const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const net = require("net");
const path = "players.db";

class Database {
  constructor() {
    this.conn = null;
    this.create();
  }

  create() {
    const exists = fs.existsSync(path);
    this.conn = new sqlite3.Database(path);

    this.conn.serialize(() => {
      this.conn.run(`CREATE TABLE IF NOT EXISTS players (
        name TEXT,
        nickname TEXT UNIQUE,
        password TEXT,
        access INTEGER,
        victory INTEGER,
        image INTEGER
      )`);

      this.conn.get(
        "SELECT * FROM players WHERE nickname = ?",
        ["admin"],
        (err, row) => {
          if (err) {
            console.error(err);
            return;
          }

          if (!row) {
            console.log("Admin account created");
            this.conn.run(
              "INSERT INTO players VALUES (?, ?, ?, ?, ?, ?)",
              ["adm", "admin", "123", 3, 9999, 4]
            );
          } else {
            console.log("Admin account already exists");
          }
        }
      );
    });
  }

  account(data, conn, addr, callback) {
    const db = new sqlite3.Database(path);
    const key = parseInt(Object.keys(data)[0]);
    let v = null;

    if (key === -99) {
      const payload = data["-99"];
      if (payload.length === 3) {
        this.create_account(db, payload[0], payload[1], payload[2], callback);
      } else if (payload.length === 2) {
        this.login(db, payload[0], payload[1], callback);
      } else {
        callback([false, 3, "Invalid data!"]);
        db.close();
      }
    } else {
      callback([false, 3, "Invalid key!"]);
      db.close();
    }
  }

  login(db, nickname, password, callback) {
    db.get("SELECT * FROM players WHERE nickname = ?", [nickname], (err, row) => {
      if (err) {
        callback([false, 3, "Server error!"]);
        db.close();
        return;
      }

      if (row) {
        if (row.password === password) {
          callback([true, 2, "Server: Logged in!", [
            row.name,
            row.nickname,
            row.password,
            row.access,
            row.victory,
            row.image,
          ]]);
        } else {
          callback([false, 3, "Wrong password!"]);
        }
      } else {
        callback([false, 3, "Account doesn't exist!"]);
      }

      db.close();
    });
  }

  create_account(db, name, nickname, password, callback) {
    db.get("SELECT * FROM players WHERE nickname = ?", [nickname], (err, row) => {
      if (err) {
        callback([false, 3, "Server error!"]);
        db.close();
        return;
      }

      if (row) {
        callback([false, 3, "Nickname already in use!"]);
        db.close();
      } else {
        db.run(
          "INSERT INTO players VALUES (?, ?, ?, ?, ?, ?)",
          [name, nickname, password, 0, 0, 0],
          (err) => {
            if (err) {
              callback([false, 3, "Failed to create account!"]);
              db.close();
              return;
            }

            db.get(
              "SELECT * FROM players WHERE nickname = ?",
              [nickname],
              (err, newRow) => {
                if (err || !newRow) {
                  callback([false, 3, "Could not verify new account"]);
                } else {
                  callback([true, 1, "Server: Account Created!", [
                    newRow.name,
                    newRow.nickname,
                    newRow.password,
                    newRow.access,
                    newRow.victory,
                    newRow.image,
                  ]]);
                }

                db.close();
              }
            );
          }
        );
      }
    });
  }

  data_send(msg) {
    try {
      this.conn.write(JSON.stringify(msg));
    } catch (e) {
      console.log("[SEND ERROR]", e.message);
    }
  }
}

module.exports = Database;

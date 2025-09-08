function on_login(player, lobby, gamerooms) {
  const msg = {
    0: [
      { players: lobby.client_get() },
      { rooms: gamerooms.get_rooms() },
      { msg: `${player.get_name()} has entered!` }
    ]
  };
  lobby.send_message_all(msg);
}

function on_logout(player, lobby, gamerooms) {
  const msg = {
    0: [
      { players: lobby.client_get() },
      { rooms: gamerooms.get_rooms() },
      { msg: `${player.get_name()} has left!` }
    ]
  };
  lobby.send_message_all(msg);
}

function MESSAGE_ALL(players, msg) {
  try {
    for (const player of players) {
      player.conn.write(JSON.stringify(msg));
    }
  } catch (e) {
    console.log(`[CUSTOM_MSG][SEND_MESSAGE] ${e}`);
  }
}

// WARNING # ERROR # ALERT
function custom_msg(players, msg_type, msg) {
  const m = {
    99: [
      { type: msg_type },
      { msg: msg }
    ]
  };

  if (Array.isArray(players)) {
    try {
      for (const player of players) {
        player.conn.write(JSON.stringify(m));
      }
    } catch (e) {
      // bỏ qua
    }
  } else {
    try {
      players.conn.write(JSON.stringify(m));
    } catch (e) {
      // bỏ qua
    }
  }
}

module.exports = {
  on_login,
  on_logout,
  MESSAGE_ALL,
  custom_msg
};

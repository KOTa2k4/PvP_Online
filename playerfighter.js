class PlayerFighter {
  constructor(player) {
    this.player = player;

    this.elements = player.elements;
    this.character = player.character;
    this.element_index = 0;

    this.name = player.get_name();
    this.health = 100;
    this.mana = 100;
    this.stamina = 100;
    this.win = 0;

    this.cooldown = Date.now();
    this.startattack = Date.now();
    this.lastattack = Date.now();
    this.shoot = false;

    this.test = false;

    this.status = Date.now();
    this.status_type = "idle";
  }

  get_cooldown() {
    return (Date.now() - this.lastattack) >= 0;
  }

  set_cooldown(x) {
    this.lastattack = Date.now() + x * 1000;
  }

  start_attack() {
    this.startattack = Date.now();
  }

  cast_stamina(x) {
    if (this.stamina >= x) {
      this.addStamina(-x);
      return true;
    }
    return false;
  }

  cast(x) {
    if (this.mana >= x) {
      this.addMana(-x);
      return true;
    }
    return false;
  }

  spell_level() {
    return Math.floor((Date.now() - this.startattack) / 1000);
  }

  cooldown_start_melee(x) {
    if (this.get_cooldown() && this.check_stamina(10)) {
      this.start_attack();
      this.shoot = false;
      return x[0];
    }
    return ["fail", "Cooldown", "Cooldown"];
  }

  cooldown_start_spell(x) {
    if (this.get_cooldown() && this.check_mana(10)) {
      this.start_attack();
      this.shoot = false;
      return x[0];
    }
    return ["fail", "Cooldown", "Cooldown"];
  }

  cooldown_realease_melee(x) {
    const ti = (Date.now() - this.startattack) / 1000;
    if (ti >= 0.5 && !this.shoot && this.cast_stamina(20)) {
      this.set_cooldown(3.5);
      this.shoot = true;
      return x[0];
    }
    return ["fail", "Spell", "Cast too soon"];
  }

  cooldown_realease_spell(x) {
    const ti = (Date.now() - this.startattack) / 1000;

    if (!this.get_cooldown()) return ["fail", "Cooldown", "Interrupted"];
    if (this.status_type === "idle") return ["fail", "Cooldown", "Need to recast"];
    if (ti <= 1) return ["fail", "Spell", "Cast too soon"];
    if (ti >= 4.5) return ["fail", "Spell", "Cast too late"];

    if (!this.shoot) {
      const sp = this.spell_level();
      if (this.cast(sp * 10)) {
        this.set_cooldown(0.5);
        this.shoot = true;
        return [x[0], sp, this.elements[this.element_index]];
      }
    }
  }

  defense(x) {
    if (this.get_cooldown() && this.check_mana(5)) {
      this.addMana(-5);
      this.set_cooldown(1);
      return x[0];
    }
    return ["fail", "Cooldown"];
  }

  charging(x) {
    if (this.get_cooldown()) {
      this.set_cooldown(1);
      return x[0];
    }
    return ["fail", "Cooldown", "Cooldown"];
  }

  damage(x) {
    if (this.status_type === "Defense") {
      this.addStamina(-x[1]);
      return "damage_blocked";
    } else {
      if (this.status_type === "attack_start") {
        this.set_cooldown(1);
        this.status_type = "idle";
      }
      this.addHealth(-x[1]);
      return x[0];
    }
  }

  change_element(x) {
    if (this.get_cooldown() && this.check_stamina(50)) {
      this.addStamina(-50);
      this.set_cooldown(1);
      this.element_index = (this.element_index + 1) % this.elements.length;
      return [x[0], this.element_index];
    }
    return ["fail", "Cooldown", "Need Stamina"];
  }

  special(x) {
    if (this.get_cooldown()) {
      const char = this.player.character_att();
      const gain = char[this.player.character].gain;
      const lose = char[this.player.character].lose;

      for (let item in lose) {
        if (item === "mana" && !this.check_mana(lose[item])) return ["fail", "Cooldown", "Not enough Mana"];
        if (item === "health" && !this.check_health(lose[item])) return ["fail", "Cooldown", "Not enough Health"];
        if (item === "energy" && !this.check_stamina(lose[item])) return ["fail", "Cooldown", "Not enough Energy"];
      }

      for (let item in lose) {
        if (item === "mana") this.addMana(-lose[item]);
        if (item === "health") this.addHealth(-lose[item]);
        if (item === "energy") this.addStamina(-lose[item]);
      }

      for (let item in gain) {
        if (item === "mana") this.addMana(gain[item]);
        if (item === "health") this.addHealth(gain[item]);
        if (item === "energy") this.addStamina(gain[item]);
      }

      return x[0];
    }

    return ["fail", "Cooldown", "Cooldown"];
  }

  action(action) {
    console.log(action);
    if (action[0] === "change_element") {
      action[0] = this.change_element(action);
      this.status_type = "idle";
      return;
    }

    if (action[0] === "damage_received") {
      action[0] = this.damage(action);
      return;
    }

    if (action[0] === "attack_release") {
      action[0] = this.cooldown_realease_spell(action);
      this.status_type = "idle";
      return;
    }

    if (action[0] === "Charge") {
      action[0] = this.charging(action);
    }

    if (action[0] === "Defense") {
      action[0] = this.defense(action);
    }

    if (action[0] === "special") {
      action[0] = this.special(action);
      this.status_type = "idle";
      return;
    }

    if (action[0] === "attack_start") {
      action[0] = this.cooldown_start_spell(action);
    }

    this.status_type = action[0];
  }

  render() {
    const elapsed = (Date.now() - this.status) / 1000;
    if (elapsed >= 0.5 && this.get_cooldown()) {
      this.status = Date.now();

      if (this.status_type === "idle") this.addStamina(5);
      if (this.status_type === "Charge") this.addMana(10);

      if (this.status_type === "Defense") {
        if (this.check_mana(5)) {
          this.addMana(-5);
        } else {
          this.status_type = "idle";
          this.test = true;
        }
      }
    }
  }

  check_health(x) {
    return this.health >= x + 1;
  }

  check_mana(x) {
    return this.mana >= x;
  }

  check_stamina(x) {
    return this.stamina >= x;
  }

  addHealth(x) {
    this.health = Math.min(Math.max(this.health + x, 0), 100);
  }

  addMana(x) {
    this.mana = Math.min(Math.max(this.mana + x, 0), 100);
  }

  addStamina(x) {
    this.stamina = Math.min(Math.max(this.stamina + x, 0), 100);
  }

  getStamina() {
    return this.stamina;
  }

  setStamina(x) {
    this.stamina = x;
  }

  getHealth() {
    return this.health;
  }

  setHealth(x) {
    this.health = x;
  }

  getMana() {
    return this.mana;
  }

  setMana(x) {
    this.mana = x;
  }

  reset() {
    this.health = 100;
    this.mana = 100;
  }

  getWin() {
    return this.win;
  }

  setWin(x) {
    this.win = x;
  }

  toString() {
    return this.name;
  }
}

module.exports = PlayerFighter;

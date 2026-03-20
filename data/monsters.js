const monsters = {
  Emby: {
    position: {
      x: 280,
      y: 325
    },
    image: {
      src: './img/embySprite.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    name: 'Emby',
    attacks: [
      attacks.Tackle,
      attacks.Fireball,
      attacks.PoisonSting,
      attacks.ThunderShock,
      attacks.IronGuard,
      attacks.Recover
    ]
  },
  Charmander: {
    position: {
      x: 280,
      y: 325
    },
    image: {
      src: './img/embySprite.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    name: 'Charmander',
    attacks: [
      attacks.Tackle,
      attacks.Fireball,
      attacks.IronGuard,
      attacks.Recover
    ]
  },
  Bulbasaur: {
    position: {
      x: 280,
      y: 325
    },
    image: {
      src: './img/bulbasaur.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    name: 'Bulbasaur',
    attacks: [
      attacks.Tackle,
      attacks.PoisonSting,
      attacks.IronGuard,
      attacks.Recover
    ]
  },
  Squirtle: {
    position: {
      x: 280,
      y: 325
    },
    image: {
      src: './img/squirtle.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    name: 'Squirtle',
    attacks: [
      attacks.Tackle,
      attacks.ThunderShock,
      attacks.IronGuard,
      attacks.Recover
    ]
  },
  Draggle: {
    position: {
      x: 800,
      y: 100
    },
    image: {
      src: './img/draggleSprite.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    isEnemy: true,
    name: 'Draggle',
    attacks: [attacks.Tackle, attacks.PoisonSting, attacks.ThunderShock]
  },
  Draggle2: {
    position: {
      x: 800,
      y: 100
    },
    image: {
      src: './img/draggleSprite.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    isEnemy: true,
    name: 'Draggle',
    attacks: [attacks.Tackle, attacks.Fireball, attacks.PoisonSting]
  },
  Draggle3: {
    position: {
      x: 800,
      y: 100
    },
    image: {
      src: './img/draggleSprite.png'
    },
    frames: {
      max: 4,
      hold: 30
    },
    animate: true,
    isEnemy: true,
    name: 'Draggle',
    attacks: [attacks.Tackle, attacks.ThunderShock, attacks.IronGuard]
  }
}

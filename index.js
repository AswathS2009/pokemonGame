const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')

// Keep sprite/map scaling crisp for pixel-art rendering.
c.imageSmoothingEnabled = false
c.webkitImageSmoothingEnabled = false
c.mozImageSmoothingEnabled = false
c.msImageSmoothingEnabled = false

canvas.width = 1024
canvas.height = 576

const collisionsMap = []
for (let i = 0; i < collisions.length; i += 70) {
  collisionsMap.push(collisions.slice(i, 70 + i))
}

const battleZonesMap = []
for (let i = 0; i < battleZones.length; i += 70) {
  battleZonesMap.push(battleZones.slice(i, 70 + i))
}

const charactersMap = []
for (let i = 0; i < charactersMapData.length; i += 70) {
  charactersMap.push(charactersMapData.slice(i, 70 + i))
}
console.log(charactersMap)

const boundaries = []
const offset = {
  x: -735,
  y: -650
}

collisionsMap.forEach((row, i) => {
  row.forEach((symbol, j) => {
    if (symbol === 1025)
      boundaries.push(
        new Boundary({
          position: {
            x: j * Boundary.width + offset.x,
            y: i * Boundary.height + offset.y
          }
        })
      )
  })
})

const battleZoneBoundaries = []

battleZonesMap.forEach((row, i) => {
  row.forEach((symbol, j) => {
    if (symbol === 1025)
      battleZoneBoundaries.push(
        new Boundary({
          position: {
            x: j * Boundary.width + offset.x,
            y: i * Boundary.height + offset.y
          }
        })
      )
  })
})

const characters = []
const villagerImg = new Image()
villagerImg.src = './img/villager/Idle.png'

const oldManImg = new Image()
oldManImg.src = './img/oldMan/Idle.png'

charactersMap.forEach((row, i) => {
  row.forEach((symbol, j) => {
    // 1026 === villager
    if (symbol === 1026) {
      characters.push(
        new Character({
          position: {
            x: j * Boundary.width + offset.x,
            y: i * Boundary.height + offset.y
          },
          image: villagerImg,
          frames: {
            max: 4,
            hold: 60
          },
          scale: 2,
          animate: true,
          dialogue: ['...', 'Hey mister, have you seen my Doggochu?']
        })
      )
    }
    // 1031 === oldMan
    else if (symbol === 1031) {
      const trainerData =
        typeof getTrainerById === 'function'
          ? getTrainerById('oldManTrainer')
          : null
      characters.push(
        new Character({
          position: {
            x: j * Boundary.width + offset.x,
            y: i * Boundary.height + offset.y
          },
          image: oldManImg,
          frames: {
            max: 4,
            hold: 60
          },
          scale: 2.5,
          dialogue:
            trainerData && trainerData
              ? trainerData.preBattleDialogue
              : ['My bones hurt'],
          role: 'trainer',
          trainerId: 'oldManTrainer'
        })
      )
    }

    if (symbol !== 0) {
      boundaries.push(
        new Boundary({
          position: {
            x: j * Boundary.width + offset.x,
            y: i * Boundary.height + offset.y
          }
        })
      )
    }
  })
})

const image = new Image()
const MAP_ASSET_VERSION = Date.now()
image.src = './img/Pellet Town.png?v=' + MAP_ASSET_VERSION

const foregroundImage = new Image()
foregroundImage.src = './img/foregroundObjects.png?v=' + MAP_ASSET_VERSION

const playerDownImage = new Image()
playerDownImage.src = './img/playerDown.png'

const playerUpImage = new Image()
playerUpImage.src = './img/playerUp.png'

const playerLeftImage = new Image()
playerLeftImage.src = './img/playerLeft.png'

const playerRightImage = new Image()
playerRightImage.src = './img/playerRight.png'

const player = new Sprite({
  position: {
    x: canvas.width / 2 - 192 / 4 / 2,
    y: canvas.height / 2 - 68 / 2
  },
  image: playerDownImage,
  frames: {
    max: 4,
    hold: 10
  },
  sprites: {
    up: playerUpImage,
    left: playerLeftImage,
    right: playerRightImage,
    down: playerDownImage
  }
})

const background = new Sprite({
  position: {
    x: offset.x,
    y: offset.y
  },
  image: image
})

const foreground = new Sprite({
  position: {
    x: offset.x,
    y: offset.y
  },
  image: foregroundImage
})

const keys = {
  w: {
    pressed: false
  },
  a: {
    pressed: false
  },
  s: {
    pressed: false
  },
  d: {
    pressed: false
  }
}

const movementKeyOrder = []

function updateMovementKeyOrder(key, isPressed) {
  const index = movementKeyOrder.indexOf(key)

  if (isPressed) {
    if (index !== -1) movementKeyOrder.splice(index, 1)
    movementKeyOrder.push(key)
  } else if (index !== -1) {
    movementKeyOrder.splice(index, 1)
  }

  lastKey = movementKeyOrder.length > 0 ? movementKeyOrder.at(-1) : ''
}

const movables = [
  background,
  ...boundaries,
  foreground,
  ...battleZoneBoundaries,
  ...characters
]
const renderables = [
  background,
  ...boundaries,
  ...battleZoneBoundaries,
  ...characters,
  player,
  foreground
]

const battle = {
  initiated: false
}

const PLAYER_SPEED = 180
let lastFrameTime = null

let worldAnimationId
function startBattleTransition(options) {
  if (battle.initiated) return
  battle.initiated = true
  window.cancelAnimationFrame(worldAnimationId)
  audio.Map.stop()
  audio.initBattle.play()
  audio.battle.play()
  gsap.to('#overlappingDiv', {
    opacity: 1,
    repeat: 3,
    yoyo: true,
    duration: 0.4,
    onComplete() {
      gsap.to('#overlappingDiv', {
        opacity: 1,
        duration: 0.4,
        onComplete() {
          try {
            initBattle(options || { type: 'wild' })
            animateBattle()
          } catch (error) {
            console.error('Battle error:', error)
          }
          gsap.to('#overlappingDiv', {
            opacity: 0,
            duration: 0.4
          })
        }
      })
    }
  })
}

function animate(timestamp = performance.now()) {
  if (lastFrameTime === null) {
    lastFrameTime = timestamp
  }

  const deltaSeconds = Math.min((timestamp - lastFrameTime) / 1000, 0.05)
  lastFrameTime = timestamp
  const frameMovement = PLAYER_SPEED * deltaSeconds

  worldAnimationId = window.requestAnimationFrame(animate)
  renderables.forEach((renderable) => {
    renderable.draw()
  })

  let moving = true
  player.animate = false

  if (battle.initiated) return

  // activate a battle
  if (keys.w.pressed || keys.a.pressed || keys.s.pressed || keys.d.pressed) {
    for (let i = 0; i < battleZoneBoundaries.length; i++) {
      const battleZone = battleZoneBoundaries[i]
      const overlappingArea =
        (Math.min(
          player.position.x + player.width,
          battleZone.position.x + battleZone.width
        ) -
          Math.max(player.position.x, battleZone.position.x)) *
        (Math.min(
          player.position.y + player.height,
          battleZone.position.y + battleZone.height
        ) -
          Math.max(player.position.y, battleZone.position.y))
      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: battleZone
        }) &&
        overlappingArea > (player.width * player.height) / 2 &&
        Math.random() < 0.01
      ) {
        startBattleTransition({ type: 'wild' })
        break
      }
    }
  }

  if (keys.w.pressed && lastKey === 'w') {
    player.animate = true
    player.image = player.sprites.up

    checkForCharacterCollision({
      characters,
      player,
      characterOffset: { x: 0, y: frameMovement }
    })

    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]
      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x,
              y: boundary.position.y + frameMovement
            }
          }
        })
      ) {
        moving = false
        break
      }
    }

    if (moving)
      movables.forEach((movable) => {
        movable.position.y += frameMovement
      })
  } else if (keys.a.pressed && lastKey === 'a') {
    player.animate = true
    player.image = player.sprites.left

    checkForCharacterCollision({
      characters,
      player,
      characterOffset: { x: frameMovement, y: 0 }
    })

    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]
      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x + frameMovement,
              y: boundary.position.y
            }
          }
        })
      ) {
        moving = false
        break
      }
    }

    if (moving)
      movables.forEach((movable) => {
        movable.position.x += frameMovement
      })
  } else if (keys.s.pressed && lastKey === 's') {
    player.animate = true
    player.image = player.sprites.down

    checkForCharacterCollision({
      characters,
      player,
      characterOffset: { x: 0, y: -frameMovement }
    })

    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]
      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x,
              y: boundary.position.y - frameMovement
            }
          }
        })
      ) {
        moving = false
        break
      }
    }

    if (moving)
      movables.forEach((movable) => {
        movable.position.y -= frameMovement
      })
  } else if (keys.d.pressed && lastKey === 'd') {
    player.animate = true
    player.image = player.sprites.right

    checkForCharacterCollision({
      characters,
      player,
      characterOffset: { x: -frameMovement, y: 0 }
    })

    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]
      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x - frameMovement,
              y: boundary.position.y
            }
          }
        })
      ) {
        moving = false
        break
      }
    }

    if (moving)
      movables.forEach((movable) => {
        movable.position.x -= frameMovement
      })
  }
}
// animate()

let lastKey = ''
window.addEventListener('keydown', (e) => {
  if (player.isInteracting) {
    switch (e.key) {
      case ' ':
        player.interactionAsset.dialogueIndex++

        const { dialogueIndex, dialogue } = player.interactionAsset
        if (dialogueIndex <= dialogue.length - 1) {
          document.querySelector('#characterDialogueBox').innerHTML =
            player.interactionAsset.dialogue[dialogueIndex]
          return
        }

        // finish conversation
        const completedCharacter = player.interactionAsset
        player.isInteracting = false
        player.interactionAsset.dialogueIndex = 0
        document.querySelector('#characterDialogueBox').style.display = 'none'

        if (
          completedCharacter &&
          completedCharacter.role === 'trainer' &&
          completedCharacter.trainerId
        ) {
          const trainerDef =
            typeof window.getTrainerById === 'function'
              ? window.getTrainerById(completedCharacter.trainerId)
              : null
          const defeated =
            typeof window.isTrainerDefeated === 'function'
              ? window.isTrainerDefeated(completedCharacter.trainerId)
              : false
          if (!defeated || (trainerDef && trainerDef.canRematch)) {
            startBattleTransition({
              type: 'trainer',
              trainerId: completedCharacter.trainerId
            })
          } else if (
            trainerDef &&
            trainerDef.postBattleDialogue &&
            trainerDef.postBattleDialogue.length > 0
          ) {
            completedCharacter.dialogue = trainerDef.postBattleDialogue
          }
        }
        break

      case 'n':
        if (confirm('Start a new game? This will erase saved progress.')) {
          if (typeof window.clearSavedGame === 'function') {
            window.clearSavedGame()
          }
          location.reload()
        }
        break
    }
    return
  }

  switch (e.key) {
    case ' ':
      if (!player.interactionAsset) return

      // beginning the conversation
      const firstMessage = player.interactionAsset.dialogue[0]
      document.querySelector('#characterDialogueBox').innerHTML = firstMessage
      document.querySelector('#characterDialogueBox').style.display = 'flex'
      player.isInteracting = true
      break
    case 'w':
      keys.w.pressed = true
      updateMovementKeyOrder('w', true)
      break
    case 'a':
      keys.a.pressed = true
      updateMovementKeyOrder('a', true)
      break

    case 's':
      keys.s.pressed = true
      updateMovementKeyOrder('s', true)
      break

    case 'd':
      keys.d.pressed = true
      updateMovementKeyOrder('d', true)
      break
  }
})

window.addEventListener('keyup', (e) => {
  switch (e.key) {
    case 'w':
      keys.w.pressed = false
      updateMovementKeyOrder('w', false)
      break
    case 'a':
      keys.a.pressed = false
      updateMovementKeyOrder('a', false)
      break
    case 's':
      keys.s.pressed = false
      updateMovementKeyOrder('s', false)
      break
    case 'd':
      keys.d.pressed = false
      updateMovementKeyOrder('d', false)
      break
  }
  if (typeof window.saveGameState === 'function') {
    window.saveGameState()
  }
})

window.addEventListener('beforeunload', () => {
  if (typeof window.saveGameState === 'function') {
    window.saveGameState()
  }
})

let clicked = false
addEventListener('click', () => {
  if (!clicked) {
    audio.Map.play()
    clicked = true
  }
})

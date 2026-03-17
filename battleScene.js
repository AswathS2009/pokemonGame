const battleBackgroundImage = new Image()
battleBackgroundImage.src = './img/battleBackground.png'
const battleBackground = new Sprite({
  position: {
    x: 0,
    y: 0
  },
  image: battleBackgroundImage
})

let draggle
let emby
let renderedSprites
let battleAnimationId
let queue

let isPlayerTurn = true
let canSwitchMonster = false
let attackButtonsLocked = false

let battlesWon = 0

// Party system
let playerParty = []
let currentPartyIndex = 0
let enemyParty = []
let currentEnemyIndex = 0

const availableEnemies = ['Draggle', 'Draggle2', 'Draggle3']

const SAVE_KEY = 'pokemonAdventureSaveV1'
let hasLoadedSave = false

function serializeMonster(monster){
  return {
    name: monster.name,
    health: monster.health,
    maxHealth: monster.maxHealth,
    level: monster.level,
    xp: monster.xp,
    cooldowns: { ...monster.cooldowns},
    statusEffects: { ...monster.statusEffects},
    defenseStage: monster.defenseStage,
    defenseBuffTurns: monster.defenseBuffTurns
  }
}

function deserializeMonster(data, fallbackMonsterData) {
  const mon = new Monster(fallbackMonsterData)

  mon.health = typeof data.health === 'number' ? data.health : mon.health
  mon.maxHealth = typeof data.maxHealth === 'number' ? data.maxHealth : mon.maxHealth
  mon.level = typeof data.level === 'number' ? data.level : mon.level
  mon.xp = typeof data.xp === 'number' ? data.xp : mon.xp
  mon.cooldowns = data.cooldowns && typeof data.cooldowns === 'objects' ? { ...data.cooldowns }: {}
  mon.statusEffects =
    data.statusEffects && typeof data.statusEffects === 'object'
      ? {
        burn: data.statusEffects.burn || 0,
        poison: data.statusEffects.poison || 0,
        stun: data.statusEffects.stun || 0
      }
      : { burn: 0, poison: 0, stun: 0 }

  mon.defenseStage = typeof data.defenseStage === 'number' ? data.defenseStage :0
  mon.defenseBuffTurns = typeof data.defenseBuffTurns === 'number' ?data.defenseBuffTurns: 0

  return mon
}

function saveGameState() {
  try {
    const saveData = {
      battlesWon,
      currentPartyIndex,
      playerParty: playerParty.map(serializeMonster),
      mapPosition:
        typeof background != 'undefined'
         ? { x: background.position.x, y: background.position.y}
         : null
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData))
  } catch (error) {
    console.warn('Save failed:',error)
  }
}

function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return false

    const saveData = JSON.parse(raw)
    if (!saveData || !Array.isArray(saveData.playerParty) || saveData.playerParty.length === 0) {
      return false
    }
    battlesWon = typeof saveData.battlesWon === 'number' ? saveData.battlesWon : 0

    playerParty = saveData.playerParty.map((m) => deserializeMonster(m, monsters.Emby))

    const requestedIndex = 
      typeof saveData.currentPartyIndex === 'number' ? saveData.currentPartyIndex : 0
    currentPartyIndex = Math.max(0, Math.min(requestedIndex, playerParty.length - 1))

    if (playerParty[currentPartyIndex].health <= 0) {
      const firstAlive = playerParty.findIndex((m) => m.health > 0)
      currentPartyIndex = firstAlive >=0 ? firstAlive : 0
    }

    if (
      saveData.mapPosition &&
      typeof saveData.mapPosition.x === 'number' &&
      typeof saveData.mapPosition.y === 'number' &&
      typeof background !== 'undefined' && 
      typeof movables !== 'undefined'
    ) {
      const dx = saveData.mapPosition.x - background.position.x
      const dy = saveData.mapPosition.y - background.position.y
      movables.forEach((movable) => {
        movable.position.x += dx
        movable.position.y += dy
      })
    }
    return true

  } catch(error) {
    console.warn('Load failed:', error)
    return false
  }
}

function clearSavedGame() {
  localStorage.removeItem(SAVE_KEY)
}

window.saveGameState = saveGameState
window.loadGameState = loadGameState
window.clearSavedGame = clearSavedGame



function setAttackButtonDisabled(disabled) {
  attackButtonsLocked = disabled
  refreshAttackButtons()
}

// Initialize player party at game start
function initializePlayerParty() {
  playerParty = []
  // Create 3 Emby monsters with different levels
  for (let i = 0; i < 3; i++) {
    const newMonster = new Monster(monsters.Emby)
    newMonster.level = 1 + i // Level 1, 2, 3
    newMonster.xp = 0
    newMonster.maxHealth = newMonster.health
    playerParty.push(newMonster)
  }
  currentPartyIndex = 0
}

// Get current active player monster
function getActivePlayerMonster() {
  return playerParty[currentPartyIndex]
}

// Switch to next available monster
function switchToNextMonster() {
  const currentIndex = currentPartyIndex
  for (let i = 1; i < playerParty.length; i++) {
    const nextIndex = (currentIndex + i) % playerParty.length
    if (playerParty[nextIndex].health > 0) {
      currentPartyIndex = nextIndex
      return playerParty[nextIndex]
    }
  }
  return null // No available monsters
}

// Get count of alive monsters in party
function getAliveMonstersCount() {
  return playerParty.filter((m) => m.health > 0).length
}

function getStatusSummary(monster) {
  const parts = []

  if (monster.statusEffects.burn > 0) {
    parts.push('Burn (' + monster.statusEffects.burn + ')')
  }

  if (monster.statusEffects.poison > 0) {
    parts.push('Poison (' + monster.statusEffects.poison + ')')
  }

  if (monster.statusEffects.stun > 0) {
    parts.push('Stun (' + monster.statusEffects.stun + ')')
  }

  if (monster.defenseBuffTurns > 0) {
    parts.push('Def+ (' + monster.defenseBuffTurns + ')')
  }

  return parts.length > 0 ? parts.join(' | ') : 'Normal'
}

function setStatusText(elementId, monster) {
  const element = document.querySelector(elementId)
  const text = getStatusSummary(monster)

  element.innerHTML = 'Status: ' + text
  element.className = 'status-text'

  if (
    monster.statusEffects.burn > 0 ||
    monster.statusEffects.poison > 0 ||
    monster.statusEffects.stun > 0
  ) {
    element.classList.add('is-danger')
  } else if (monster.defenseBuffTurns > 0) {
    element.classList.add('is-buff')
  }
}

function updateStatusDisplay() {
  if (!emby || !draggle) return

  setStatusText('#playerStatusText', emby)
  setStatusText('#enemyStatusText', draggle)
}

function refreshAttackButtons() {
  document.querySelectorAll('#attacksBox button').forEach((button) => {
    const attackName = button.dataset.attackName || button.innerText
    const selectedAttack = attacks[attackName]
    const cooldown =
      emby && emby.cooldowns ? emby.cooldowns[attackName] || 0 : 0

    button.innerHTML =
      cooldown > 0
        ? selectedAttack.name + ' (CD ' + cooldown + ')'
        : selectedAttack.name
    button.disabled = attackButtonsLocked || cooldown > 0
  })
}

// Update HP text displays
function updateHealthDisplay() {
  const playerMon = getActivePlayerMonster()
  const enemyMon = draggle

  document.querySelector('#playerHPText').innerHTML =
    playerMon.health + '/' + playerMon.maxHealth + ' HP'
  document.querySelector('#enemyHPText').innerHTML =
    enemyMon.health + '/' + enemyMon.maxHealth + ' HP'

  // Update party display as well
  updatePartyDisplay()
  updateStatusDisplay()
  refreshAttackButtons()
}

// Update party display UI
function updatePartyDisplay() {
  const partyList = document.querySelector('#partyList')
  partyList.innerHTML = ''

  playerParty.forEach((mon, index) => {
    const status =
      mon.health <= 0 ? '(Fainted)' : mon.health + '/' + mon.maxHealth
    const color =
      mon.health <= 0
        ? '#999'
        : mon.health < mon.maxHealth * 0.3
          ? '#ff0000'
          : '#000'
    const bold = currentPartyIndex === index ? 'bold' : 'normal'

    const html = `
      <div style="
        margin: 4px 0;
        font-weight: ${bold};
        color: ${color};
        padding: 4px;
        border: ${currentPartyIndex === index ? '1px solid black' : 'none'};
      ">
        ${index + 1}. ${mon.name}
        <br/>
        <span style="font-size: 7px;">${status}</span>
      </div>
    `
    partyList.innerHTML += html
  })
}

function initBattle() {
  document.querySelector('#userInterface').style.display = 'block'
  document.querySelector('#partyDisplay').style.display = 'block'
  document.querySelector('#dialogueBox').style.display = 'none'
  document.querySelector('#enemyHealthBar').style.width = '100%'
  document.querySelector('#playerHealthBar').style.width = '100%'
  document.querySelector('#enemyHealthBar').style.backgroundColor = '#4efb38'
  document.querySelector('#playerHealthBar').style.backgroundColor = '#4efb38'
  document.querySelector('#attacksBox').replaceChildren()

  // Initialize party if not done yet
  if (playerParty.length === 0) {
    if (!hasLoadedSave) {
      hasLoadedSave = loadGameState()
    }
    if (!hasLoadedSave) {
      initializePlayerParty()
    }
  }

  const randomEnemyName =
    availableEnemies[Math.floor(Math.random() * availableEnemies.length)]

  draggle = new Monster(monsters[randomEnemyName])
  draggle.maxHealth = draggle.health

  emby = getActivePlayerMonster()

  // Update UI with current monster names
  document.querySelector('#userInterface').querySelector('h1').innerHTML =
    draggle.name
  document.querySelector('#userInterface').querySelectorAll('h1')[1].innerHTML =
    emby.name + ' (Lv. ' + emby.level + ')'

  renderedSprites = [draggle, emby]
  queue = []
  isPlayerTurn = true
  canSwitchMonster = false

  updateHealthDisplay()
  updatePartyDisplay()

  emby.attacks.forEach((attack) => {
    const button = document.createElement('button')
    button.innerHTML = attack.name
    button.dataset.attackName = attack.name
    document.querySelector('#attacksBox').append(button)
  })

  // our event listener for our buttons (attack)
  document.querySelectorAll('#attacksBox button').forEach((button) => {
    button.addEventListener('click', (e) => {
      if (!isPlayerTurn) return
      isPlayerTurn = false
      setAttackButtonDisabled(true)

      const selectedAttack = attacks[e.currentTarget.innerHTML]
      const playerAction = emby.attack({
        attack: selectedAttack,
        recipient: draggle,
        renderedSprites
      })

      updateHealthDisplay()

      if (playerAction && playerAction.cooldownBlocked) {
        isPlayerTurn = true
        setAttackButtonDisabled(false)
        return
      }

      if (emby.health <= 0) {
        queue.push(() => {
          emby.faint()
        })

        queue.push(() => {
          if (getAliveMonstersCount() > 1) {
            canSwitchMonster = true
            document.querySelector('#dialogueBox').innerHTML =
              emby.name +
              ' fainted! Press SPACE to switch Pokemon or click here to continue'
            document.querySelector('#dialogueBox').style.display = 'block'
          } else {
            gsap.to('#overlappingDiv', {
              opacity: 1,
              onComplete: () => {
                cancelAnimationFrame(battleAnimationId)
                animate()
                document.querySelector('#userInterface').style.display = 'none'
                document.querySelector('#partyDisplay').style.display = 'none'
                gsap.to('#overlappingDiv', { opacity: 0 })
                battle.initiated = false
                audio.Map.play()
              }
            })
          }
        })
        return
      }

      if (draggle.health <= 0) {
        queue.push(() => {
          draggle.faint()
        })
        queue.push(() => {
          battlesWon++
          emby.xp += 30
          saveGameState()
          // Level up if XP reaches 100
          if (emby.xp >= 100) {
            emby.xp = emby.xp - 100
            emby.level++
            document.querySelector('#dialogueBox').innerHTML =
              'Level Up! ' + emby.name + ' is now level ' + emby.level + '!'
            document.querySelector('#dialogueBox').style.display = 'block'
          } else {
            document.querySelector('#dialogueBox').innerHTML =
              'Victory! Battles won: ' + battlesWon
            document.querySelector('#dialogueBox').style.display = 'block'
          }
        })
        queue.push(() => {
          //fade back to black
          gsap.to('#overlappingDiv', {
            opacity: 1,
            onComplete: () => {
              cancelAnimationFrame(battleAnimationId)
              animate()
              document.querySelector('#userInterface').style.display = 'none'
              document.querySelector('#partyDisplay').style.display = 'none'

              gsap.to('#overlappingDiv', {
                opacity: 0
              })

              battle.initiated = false
              audio.Map.play()
            }
          })
        })
        return
      }

      const availableAttacks = draggle.attacks.filter((atk) => {
        return !draggle.cooldowns[atk.name]
      })

      const enemyAttackPool =
        availableAttacks.length > 0 ? availableAttacks : draggle.attacks
      // draggle or enemy attacks right here
      const randomAttack =
        enemyAttackPool[Math.floor(Math.random() * enemyAttackPool.length)]

      queue.push(() => {
        draggle.attack({
          attack: randomAttack,
          recipient: emby,
          renderedSprites
        })

        updateHealthDisplay()

        if (emby.health <= 0) {
          queue.push(() => {
            emby.faint()
          })

          queue.push(() => {
            // Check if player has more monsters
            if (getAliveMonstersCount() > 1) {
              // Show switch prompt
              canSwitchMonster = true
              document.querySelector('#dialogueBox').innerHTML =
                emby.name +
                ' fainted! Press SPACE to switch Pokemon or click here to continue'
              document.querySelector('#dialogueBox').style.display = 'block'
            } else {
              // Game over
              gsap.to('#overlappingDiv', {
                opacity: 1,
                onComplete: () => {
                  cancelAnimationFrame(battleAnimationId)
                  animate()
                  document.querySelector('#userInterface').style.display =
                    'none'
                  document.querySelector('#partyDisplay').style.display = 'none'

                  gsap.to('#overlappingDiv', {
                    opacity: 0
                  })

                  battle.initiated = false
                  audio.Map.play()
                }
              })
            }
          })
        }
      })
    })

    button.addEventListener('mouseenter', (e) => {
      const selectedAttack = attacks[e.currentTarget.dataset.attackName]
      if (!selectedAttack) return
      document.querySelector('#attackType').innerHTML =
        selectedAttack.type +
        (emby.cooldowns[selectedAttack.name]
          ? ' (CD: ' + emby.cooldowns[selectedAttack.name] + ')'
          : '')
      document.querySelector('#attackType').style.color = selectedAttack.color
    })
  })
  setAttackButtonDisabled(false)
  updateStatusDisplay()
  refreshAttackButtons()
}

function animateBattle() {
  battleAnimationId = window.requestAnimationFrame(animateBattle)
  battleBackground.draw()

  renderedSprites.forEach((sprite) => {
    sprite.draw()
  })
}
if(!hasLoadedSave) {
  hasLoadedSave = loadGameState()
}
if (!hasLoadedSave && playerParty.length === 0) {
  initializePlayerParty()
}
animate()
// initBattle()
// animateBattle()

function activatePartyMonster(targetIndex) {
  const targetMonster = playerParty[targetIndex]
  if (!targetMonster || targetMonster.health <= 0) return false

  currentPartyIndex = targetIndex
  emby = targetMonster
  emby.position = { x: 280, y: 325 }
  emby.opacity = 1
  renderedSprites[1] = emby

  document.querySelector('#userInterface').querySelectorAll('h1')[1].innerHTML =
    emby.name + ' (Lv. ' + emby.level + ')'

  updateHealthDisplay()
  updatePartyDisplay()
  document.querySelector('#dialogueBox').style.display = 'none'
  isPlayerTurn = true
  canSwitchMonster = false
  setAttackButtonDisabled(false)
  refreshAttackButtons()
  saveGameState()
  return true
}

// Party switching with number keys during battle
document.addEventListener('keydown', (e) => {
  if (!battle.initiated) return

  const key = parseInt(e.key)
  if (Number.isNaN(key) || key < 1 || key > playerParty.length) return

  if (!canSwitchMonster && !isPlayerTurn) return

  const targetIndex = key - 1
  if (targetIndex === currentPartyIndex) return

  activatePartyMonster(targetIndex)
})

document.querySelector('#dialogueBox').addEventListener('click', (e) => {
  if (canSwitchMonster) {
    // If a monster fainted, prompt to switch
    const nextMonster = switchToNextMonster()
    if (nextMonster) {
      activatePartyMonster(currentPartyIndex)
      e.currentTarget.style.display = 'none'
    }
  } else if (queue.length > 0) {
    queue[0]()
    queue.shift()
  } else {
    e.currentTarget.style.display = 'none'
    isPlayerTurn = true
    setAttackButtonDisabled(false)
  }
})

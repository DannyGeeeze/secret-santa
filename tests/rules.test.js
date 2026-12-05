// Firestore security rules tests. Run with:  npm run test:rules
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

let env

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-secret-santa',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const as = (uid) => env.authenticatedContext(uid).firestore()

function groupData(uid, code, overrides = {}) {
  return {
    name: 'Cross-Country Team',
    code,
    budget: 25,
    drawDate: '2026-12-08',
    exchangeDate: '2026-12-18',
    organizerId: uid,
    organizerName: 'Sam Rivera',
    status: 'open',
    memberIds: [uid],
    memberCount: 1,
    createdAt: serverTimestamp(),
    ...overrides,
  }
}

const member = (name) => ({ name, photoURL: null, joinedAt: serverTimestamp() })

// Same writes the app's createGroup() makes, as one batch.
function createBatch(db, uid, groupId, code, overrides) {
  const b = writeBatch(db)
  b.set(doc(db, 'groups', groupId), groupData(uid, code, overrides))
  b.set(doc(db, 'codes', code), { groupId })
  b.set(doc(db, 'groups', groupId, 'members', uid), member('Sam Rivera'))
  return b
}

// Same writes the app's joinGroup() makes.
function joinBatch(db, uid, groupId, name = 'Jordan Lee') {
  const b = writeBatch(db)
  b.update(doc(db, 'groups', groupId), { memberIds: arrayUnion(uid), memberCount: increment(1) })
  b.set(doc(db, 'groups', groupId, 'members', uid), member(name))
  return b
}

async function seedGroup() {
  await createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX').commit()
}

describe('creating a group', () => {
  it('lets a signed-in user create a group with its code and themselves as member', async () => {
    await assertSucceeds(createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX').commit())
  })

  it('lets the draw and exchange dates be left out', async () => {
    const db = as('sam')
    const b = writeBatch(db)
    const { drawDate: _d, exchangeDate: _e, ...noDates } = groupData('sam', 'K7Q2MX')
    b.set(doc(db, 'groups', 'g1'), noDates)
    b.set(doc(db, 'codes', 'K7Q2MX'), { groupId: 'g1' })
    b.set(doc(db, 'groups', 'g1', 'members', 'sam'), member('Sam Rivera'))
    await assertSucceeds(b.commit())
  })

  it('rejects a date that is not YYYY-MM-DD', async () => {
    await assertFails(createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX', { drawDate: 'soon' }).commit())
    await assertFails(createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX', { exchangeDate: null }).commit())
  })

  it('rejects signed-out users', async () => {
    const db = env.unauthenticatedContext().firestore()
    await assertFails(createBatch(db, 'sam', 'g1', 'K7Q2MX').commit())
  })

  it('rejects making someone else the organizer', async () => {
    await assertFails(createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX', { organizerId: 'jordan' }).commit())
  })

  it('rejects a group that starts already drawn or with extra members', async () => {
    await assertFails(createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX', { status: 'drawn' }).commit())
    await assertFails(
      createBatch(as('sam'), 'sam', 'g1', 'K7Q2MX', { memberIds: ['sam', 'jordan'], memberCount: 2 }).commit(),
    )
  })

  it('rejects a group without its code document', async () => {
    const db = as('sam')
    const b = writeBatch(db)
    b.set(doc(db, 'groups', 'g1'), groupData('sam', 'K7Q2MX'))
    b.set(doc(db, 'groups', 'g1', 'members', 'sam'), member('Sam'))
    await assertFails(b.commit())
  })

  it('rejects taking over an existing code', async () => {
    await seedGroup()
    await assertFails(createBatch(as('mallory'), 'mallory', 'g2', 'K7Q2MX').commit())
  })
})

describe('finding a group by code', () => {
  it('lets a signed-in non-member read the code and group preview', async () => {
    await seedGroup()
    const db = as('jordan')
    await assertSucceeds(getDoc(doc(db, 'codes', 'K7Q2MX')))
    await assertSucceeds(getDoc(doc(db, 'groups', 'g1')))
  })

  it('does not let anyone list all codes or all groups', async () => {
    await seedGroup()
    const db = as('jordan')
    await assertFails(getDocs(collection(db, 'codes')))
    await assertFails(getDocs(collection(db, 'groups')))
  })

  it('hides member names from non-members', async () => {
    await seedGroup()
    await assertFails(getDocs(collection(as('jordan'), 'groups', 'g1', 'members')))
  })
})

describe('joining', () => {
  it('lets a user join an open group', async () => {
    await seedGroup()
    await assertSucceeds(joinBatch(as('jordan'), 'jordan', 'g1').commit())
    await assertSucceeds(getDocs(collection(as('jordan'), 'groups', 'g1', 'members')))
  })

  it('shows joined groups on Home via the memberIds query', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    const db = as('jordan')
    await assertSucceeds(getDocs(query(collection(db, 'groups'), where('memberIds', 'array-contains', 'jordan'))))
  })

  it('rejects adding someone else', async () => {
    await seedGroup()
    const db = as('jordan')
    const b = writeBatch(db)
    b.update(doc(db, 'groups', 'g1'), { memberIds: arrayUnion('priya'), memberCount: increment(1) })
    b.set(doc(db, 'groups', 'g1', 'members', 'priya'), member('Priya'))
    await assertFails(b.commit())
  })

  it('rejects joining without a member entry, or with a wrong count', async () => {
    await seedGroup()
    const db = as('jordan')
    await assertFails(updateDoc(doc(db, 'groups', 'g1'), { memberIds: arrayUnion('jordan'), memberCount: increment(1) }))
    const b = writeBatch(db)
    b.update(doc(db, 'groups', 'g1'), { memberIds: arrayUnion('jordan'), memberCount: increment(5) })
    b.set(doc(db, 'groups', 'g1', 'members', 'jordan'), member('Jordan'))
    await assertFails(b.commit())
  })

  it('rejects changing anything else while joining', async () => {
    await seedGroup()
    const db = as('jordan')
    const b = writeBatch(db)
    b.update(doc(db, 'groups', 'g1'), {
      memberIds: arrayUnion('jordan'),
      memberCount: increment(1),
      budget: 1000,
    })
    b.set(doc(db, 'groups', 'g1', 'members', 'jordan'), member('Jordan'))
    await assertFails(b.commit())
  })

  it('rejects joining a group whose names are drawn', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'groups', 'g1'), { ...groupData('sam', 'K7Q2MX'), status: 'drawn' })
    })
    await assertFails(joinBatch(as('jordan'), 'jordan', 'g1').commit())
  })

  it('rejects removing other members', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await assertFails(updateDoc(doc(as('jordan'), 'groups', 'g1'), { memberIds: ['jordan'], memberCount: 1 }))
  })
})

describe('the hat (drawing names)', () => {
  const people = { sam: 'Sam Rivera', jordan: 'Jordan Lee', priya: 'Priya Mehta' }

  async function seedThree() {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1', people.jordan).commit()
    await joinBatch(as('priya'), 'priya', 'g1', people.priya).commit()
  }

  const openHat = (db) => updateDoc(doc(db, 'groups', 'g1'), { status: 'drawn', drawnCount: 0, drawnAt: serverTimestamp() })

  // The same writes the app's drawFromHat() makes.
  function drawBatch(db, uid, position) {
    const b = writeBatch(db)
    b.set(doc(db, 'groups', 'g1', 'positions', String(position)), { uid, name: people[uid] ?? uid })
    b.set(doc(db, 'groups', 'g1', 'seats', uid), { position })
    b.update(doc(db, 'groups', 'g1'), { drawnCount: increment(1) })
    return b
  }

  async function seedDrawn() {
    await seedThree()
    await openHat(as('sam'))
    // circle: 0 sam → 1 jordan → 2 priya → back to sam
    await drawBatch(as('sam'), 'sam', 0).commit()
    await drawBatch(as('jordan'), 'jordan', 1).commit()
    await drawBatch(as('priya'), 'priya', 2).commit()
  }

  it('lets the organizer open the hat once there are 3 people, and nobody else', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await assertFails(openHat(as('sam'))) // only 2 people
    await joinBatch(as('priya'), 'priya', 'g1', people.priya).commit()
    await assertFails(openHat(as('jordan'))) // not the organizer
    await assertSucceeds(openHat(as('sam')))
    // nobody can join after
    await assertFails(joinBatch(as('theo'), 'theo', 'g1', 'Theo').commit())
  })

  it('does not let the organizer skip ahead or change other things when opening', async () => {
    await seedThree()
    await assertFails(updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn' }))
    await assertFails(
      updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn', drawnCount: 3, drawnAt: serverTimestamp() }),
    )
    await assertFails(
      updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn', drawnCount: 0, drawnAt: serverTimestamp(), budget: 1 }),
    )
  })

  it('lets each member take one seat, only after the hat is open', async () => {
    await seedThree()
    await assertFails(drawBatch(as('jordan'), 'jordan', 1).commit()) // hat not open
    await openHat(as('sam'))
    await assertSucceeds(drawBatch(as('jordan'), 'jordan', 1).commit())
    await assertFails(drawBatch(as('jordan'), 'jordan', 2).commit()) // second seat
    await assertFails(drawBatch(as('priya'), 'priya', 1).commit()) // seat taken
    await assertFails(drawBatch(as('mallory'), 'mallory', 2).commit()) // not a member
    await assertFails(drawBatch(as('priya'), 'priya', 3).commit()) // no such seat
  })

  it('rejects a seat without the count bump, or in someone else’s name', async () => {
    await seedThree()
    await openHat(as('sam'))
    const db = as('jordan')
    const noCount = writeBatch(db)
    noCount.set(doc(db, 'groups', 'g1', 'positions', '1'), { uid: 'jordan', name: 'Jordan' })
    noCount.set(doc(db, 'groups', 'g1', 'seats', 'jordan'), { position: 1 })
    await assertFails(noCount.commit())

    const other = writeBatch(db)
    other.set(doc(db, 'groups', 'g1', 'positions', '1'), { uid: 'priya', name: 'Priya' })
    other.set(doc(db, 'groups', 'g1', 'seats', 'jordan'), { position: 1 })
    other.update(doc(db, 'groups', 'g1'), { drawnCount: increment(1) })
    await assertFails(other.commit())

    await assertFails(updateDoc(doc(db, 'groups', 'g1'), { drawnCount: increment(1) })) // count without a seat
  })

  it('shows you only your own seat and the person after you', async () => {
    await seedDrawn()
    const db = as('sam') // seat 0, gives to seat 1 (jordan)
    await assertSucceeds(getDoc(doc(db, 'groups', 'g1', 'seats', 'sam')))
    await assertSucceeds(getDoc(doc(db, 'groups', 'g1', 'positions', '0')))
    const next = await getDoc(doc(db, 'groups', 'g1', 'positions', '1'))
    if (next.data().uid !== 'jordan') throw new Error('expected jordan')
    await assertFails(getDoc(doc(db, 'groups', 'g1', 'positions', '2'))) // the organizer can't see the rest
    await assertFails(getDoc(doc(db, 'groups', 'g1', 'seats', 'jordan')))
    await assertFails(getDocs(collection(db, 'groups', 'g1', 'positions')))
    await assertFails(getDocs(collection(db, 'groups', 'g1', 'seats')))
    // the last seat wraps around to the first
    await assertSucceeds(getDoc(doc(as('priya'), 'groups', 'g1', 'positions', '0')))
  })

  it('shows nothing before you draw, and nothing to outsiders', async () => {
    await seedThree()
    await openHat(as('sam'))
    await drawBatch(as('jordan'), 'jordan', 1).commit()
    await assertFails(getDoc(doc(as('sam'), 'groups', 'g1', 'positions', '1')))
    await assertFails(getDoc(doc(as('mallory'), 'groups', 'g1', 'positions', '1')))
  })

  it('lets you wait for the seat after yours before it is taken', async () => {
    await seedThree()
    await openHat(as('sam'))
    await drawBatch(as('sam'), 'sam', 0).commit()
    const next = await assertSucceeds(getDoc(doc(as('sam'), 'groups', 'g1', 'positions', '1')))
    if (next.exists()) throw new Error('should be empty')
  })

  it('never lets anyone change or remove seats', async () => {
    await seedDrawn()
    await assertFails(setDoc(doc(as('sam'), 'groups', 'g1', 'seats', 'sam'), { position: 2 }))
    await assertFails(setDoc(doc(as('sam'), 'groups', 'g1', 'positions', '0'), { uid: 'sam', name: 'Santa' }))
  })

  it('does not let the organizer open the hat twice', async () => {
    await seedThree()
    await openHat(as('sam'))
    await drawBatch(as('jordan'), 'jordan', 1).commit()
    await assertFails(openHat(as('sam'))) // would reset the count
  })

  it('never lets the draw count go down or jump', async () => {
    await seedThree()
    await openHat(as('sam'))
    await assertFails(updateDoc(doc(as('jordan'), 'groups', 'g1'), { drawnCount: increment(-1) }))
    const db = as('jordan')
    const jump = writeBatch(db)
    jump.set(doc(db, 'groups', 'g1', 'positions', '1'), { uid: 'jordan', name: 'Jordan' })
    jump.set(doc(db, 'groups', 'g1', 'seats', 'jordan'), { position: 1 })
    jump.update(doc(db, 'groups', 'g1'), { drawnCount: increment(2) })
    await assertFails(jump.commit())
  })

  it('works the whole way through for a group with no dates', async () => {
    const db = as('sam')
    const b = writeBatch(db)
    const { drawDate: _d, exchangeDate: _e, ...noDates } = groupData('sam', 'K7Q2MX')
    b.set(doc(db, 'groups', 'g1'), noDates)
    b.set(doc(db, 'codes', 'K7Q2MX'), { groupId: 'g1' })
    b.set(doc(db, 'groups', 'g1', 'members', 'sam'), member('Sam Rivera'))
    await b.commit()
    await assertSucceeds(joinBatch(as('jordan'), 'jordan', 'g1', people.jordan).commit())
    await assertSucceeds(joinBatch(as('priya'), 'priya', 'g1', people.priya).commit())
    await assertSucceeds(openHat(as('sam')))
    await assertSucceeds(drawBatch(as('priya'), 'priya', 0).commit())
    await assertSucceeds(drawBatch(as('sam'), 'sam', 2).commit())
    await assertSucceeds(drawBatch(as('jordan'), 'jordan', 1).commit())
    const next = await getDoc(doc(as('sam'), 'groups', 'g1', 'positions', '0')) // seat 2 wraps to 0
    if (next.data().uid !== 'priya') throw new Error('expected priya')
  })
})

describe('wish lists', () => {
  const wishes = ['Cozy wool socks (size M)', 'A paperback mystery novel']

  async function seedDrawnWithWishes() {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'groups', 'g1'), {
        ...groupData('sam', 'K7Q2MX'),
        status: 'drawn',
        drawnCount: 3,
        memberIds: ['sam', 'jordan', 'priya'],
        memberCount: 3,
      })
      // circle: sam → jordan → priya → sam
      const order = ['sam', 'jordan', 'priya']
      for (const [i, uid] of order.entries()) {
        await setDoc(doc(db, 'groups', 'g1', 'seats', uid), { position: i })
        await setDoc(doc(db, 'groups', 'g1', 'positions', String(i)), { uid, name: uid })
        await setDoc(doc(db, 'groups', 'g1', 'wishlists', uid), { wishes })
      }
    })
  }

  it('lets you save and read your own list, and nobody else read it', async () => {
    const mine = doc(as('jordan'), 'users', 'jordan')
    await assertSucceeds(setDoc(mine, { wishes, updatedAt: serverTimestamp() }))
    await assertSucceeds(getDoc(mine))
    await assertFails(getDoc(doc(as('sam'), 'users', 'jordan')))
    await assertFails(setDoc(doc(as('sam'), 'users', 'jordan'), { wishes: [], updatedAt: serverTimestamp() }))
  })

  it('rejects lists that are too long, have long or empty items, or extra fields', async () => {
    const mine = doc(as('jordan'), 'users', 'jordan')
    await assertFails(setDoc(mine, { wishes: Array.from({ length: 11 }, (_, i) => `idea ${i}`), updatedAt: serverTimestamp() }))
    await assertFails(setDoc(mine, { wishes: ['x'.repeat(101)], updatedAt: serverTimestamp() }))
    await assertFails(setDoc(mine, { wishes: ['ok', ''], updatedAt: serverTimestamp() }))
    await assertFails(setDoc(mine, { wishes: ['ok', 42], updatedAt: serverTimestamp() }))
    await assertFails(setDoc(mine, { wishes, updatedAt: serverTimestamp(), note: 'hi' }))
    await assertSucceeds(setDoc(mine, { wishes: Array.from({ length: 10 }, (_, i) => `idea ${i}`), updatedAt: serverTimestamp() }))
  })

  it('lets only the person who drew you read your list in a group', async () => {
    await seedDrawnWithWishes()
    // sam drew jordan
    await assertSucceeds(getDoc(doc(as('sam'), 'groups', 'g1', 'wishlists', 'jordan')))
    // priya is in the group but didn't draw jordan; the organizer can't snoop either
    await assertFails(getDoc(doc(as('priya'), 'groups', 'g1', 'wishlists', 'jordan')))
    await assertFails(getDoc(doc(as('sam'), 'groups', 'g1', 'wishlists', 'priya')))
    await assertFails(getDocs(collection(as('sam'), 'groups', 'g1', 'wishlists')))
    // outsiders can't read any
    await assertFails(getDoc(doc(as('mallory'), 'groups', 'g1', 'wishlists', 'jordan')))
    // you can always read your own copy
    await assertSucceeds(getDoc(doc(as('jordan'), 'groups', 'g1', 'wishlists', 'jordan')))
  })

  it('hides lists from everyone before names are drawn', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await assertSucceeds(setDoc(doc(as('jordan'), 'groups', 'g1', 'wishlists', 'jordan'), { wishes }))
    await assertFails(getDoc(doc(as('sam'), 'groups', 'g1', 'wishlists', 'jordan')))
  })

  it('lets you copy your list into a group while joining it, and update it after the draw', async () => {
    await seedGroup()
    const db = as('jordan')
    const b = joinBatch(db, 'jordan', 'g1')
    b.set(doc(db, 'groups', 'g1', 'wishlists', 'jordan'), { wishes })
    await assertSucceeds(b.commit())

    await seedDrawnWithWishes()
    await assertSucceeds(setDoc(doc(as('jordan'), 'groups', 'g1', 'wishlists', 'jordan'), { wishes: ['Dark chocolate'] }))
  })

  it('does not let you write someone else’s list, or one in a group you are not in', async () => {
    await seedDrawnWithWishes()
    await assertFails(setDoc(doc(as('sam'), 'groups', 'g1', 'wishlists', 'jordan'), { wishes: ['coal'] }))
    await assertFails(setDoc(doc(as('mallory'), 'groups', 'g1', 'wishlists', 'mallory'), { wishes }))
  })
})

describe('editing and deleting groups', () => {
  // The same writes the app's deleteGroup() makes.
  function deleteBatch(db, { groupId = 'g1', code = 'K7Q2MX', memberIds, memberCount = memberIds.length }) {
    const b = writeBatch(db)
    for (let n = 0; n < memberCount; n++) b.delete(doc(db, 'groups', groupId, 'positions', String(n)))
    for (const uid of memberIds) {
      b.delete(doc(db, 'groups', groupId, 'seats', uid))
      b.delete(doc(db, 'groups', groupId, 'wishlists', uid))
      b.delete(doc(db, 'groups', groupId, 'members', uid))
    }
    b.delete(doc(db, 'codes', code))
    b.delete(doc(db, 'groups', groupId))
    return b
  }

  it('lets the organizer change the name, budget and dates, or clear the dates', async () => {
    await seedGroup()
    const g = doc(as('sam'), 'groups', 'g1')
    await assertSucceeds(updateDoc(g, { name: 'Renamed', budget: 40 }))
    await assertSucceeds(updateDoc(g, { drawDate: '2026-12-20', exchangeDate: '2026-12-26' }))
    await assertSucceeds(updateDoc(g, { drawDate: deleteField(), exchangeDate: deleteField() }))
  })

  it('rejects bad edits and edits by anyone but the organizer', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    const g = doc(as('sam'), 'groups', 'g1')
    await assertFails(updateDoc(doc(as('jordan'), 'groups', 'g1'), { name: 'Mine now' }))
    await assertFails(updateDoc(g, { name: '' }))
    await assertFails(updateDoc(g, { budget: -5 }))
    await assertFails(updateDoc(g, { drawDate: 'tomorrow' }))
    await assertFails(updateDoc(g, { organizerId: 'jordan' }))
    await assertFails(updateDoc(g, { status: 'drawn' }))
    await assertFails(updateDoc(g, { code: 'ABCDEF' }))
    await assertFails(updateDoc(g, { memberCount: 9 }))
  })

  it('still lets the organizer edit details after the hat is open', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await joinBatch(as('priya'), 'priya', 'g1', 'Priya').commit()
    await updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn', drawnCount: 0, drawnAt: serverTimestamp() })
    await assertSucceeds(updateDoc(doc(as('sam'), 'groups', 'g1'), { exchangeDate: '2026-12-31' }))
    await assertFails(updateDoc(doc(as('sam'), 'groups', 'g1'), { exchangeDate: '2026-12-30', drawnCount: 5 }))
  })

  it('lets the organizer delete a group with everything in it, after the draw too', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await joinBatch(as('priya'), 'priya', 'g1', 'Priya').commit()
    await setDoc(doc(as('jordan'), 'groups', 'g1', 'wishlists', 'jordan'), { wishes: ['Socks'] })
    await updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn', drawnCount: 0, drawnAt: serverTimestamp() })
    const jdb = as('jordan')
    const draw = writeBatch(jdb)
    draw.set(doc(jdb, 'groups', 'g1', 'positions', '1'), { uid: 'jordan', name: 'Jordan' })
    draw.set(doc(jdb, 'groups', 'g1', 'seats', 'jordan'), { position: 1 })
    draw.update(doc(jdb, 'groups', 'g1'), { drawnCount: increment(1) })
    await draw.commit()

    await assertSucceeds(deleteBatch(as('sam'), { memberIds: ['sam', 'jordan', 'priya'] }).commit())
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      for (const path of ['groups/g1', 'codes/K7Q2MX', 'groups/g1/wishlists/jordan', 'groups/g1/seats/jordan',
        'groups/g1/positions/1', 'groups/g1/members/jordan']) {
        if ((await getDoc(doc(db, path))).exists()) throw new Error(`${path} was left behind`)
      }
    })
  })

  it('does not let anyone else delete a group, or delete pieces of one that stays', async () => {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await assertFails(deleteBatch(as('jordan'), { memberIds: ['sam', 'jordan'] }).commit())
    await assertFails(deleteDoc(doc(as('sam'), 'groups', 'g1'))) // code left behind
    await assertFails(deleteDoc(doc(as('sam'), 'codes', 'K7Q2MX'))) // group left behind
    await assertFails(deleteDoc(doc(as('sam'), 'groups', 'g1', 'members', 'jordan')))
    await assertFails(deleteDoc(doc(as('jordan'), 'groups', 'g1', 'members', 'jordan')))
  })
})

describe('other data', () => {
  it('keeps each person’s own profile private', async () => {
    await assertSucceeds(setDoc(doc(as('sam'), 'users', 'sam'), { wishes: ['Socks'], updatedAt: serverTimestamp() }))
    await assertFails(getDoc(doc(as('jordan'), 'users', 'sam')))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users', 'sam')))
    await assertFails(setDoc(doc(as('jordan'), 'users', 'sam'), { wishes: [], updatedAt: serverTimestamp() }))
    await assertFails(getDocs(collection(as('sam'), 'users')))
  })

  it('denies anything outside the known collections', async () => {
    await assertFails(setDoc(doc(as('sam'), 'admin', 'x'), { a: 1 }))
    await assertFails(getDoc(doc(as('sam'), 'admin', 'x')))
  })
})

describe('opening the hat seats everyone at once', () => {
  const names = { sam: 'Sam Rivera', jordan: 'Jordan Lee', priya: 'Priya Mehta', theo: 'Theo' }

  async function seedMembers(uids) {
    await seedGroup()
    for (const uid of uids.slice(1)) await joinBatch(as(uid), uid, 'g1', names[uid] ?? uid).commit()
  }

  // The same writes the app's openHat() makes: order[i] sits in seat i.
  function openAllBatch(db, order, { drawnCount = order.length } = {}) {
    const b = writeBatch(db)
    order.forEach((uid, i) => {
      b.set(doc(db, 'groups', 'g1', 'positions', String(i)), { uid, name: names[uid] ?? uid })
      b.set(doc(db, 'groups', 'g1', 'seats', uid), { position: i })
    })
    b.update(doc(db, 'groups', 'g1'), { status: 'drawn', drawnCount, drawnAt: serverTimestamp() })
    return b
  }

  it('lets the organizer seat everyone, and then each person sees only their own match', async () => {
    await seedMembers(['sam', 'jordan', 'priya'])
    // circle: priya → sam → jordan → priya
    await assertSucceeds(openAllBatch(as('sam'), ['priya', 'sam', 'jordan']).commit())
    const next = async (uid, n) => (await getDoc(doc(as(uid), 'groups', 'g1', 'positions', String(n)))).data().uid
    if ((await next('priya', 1)) !== 'sam') throw new Error('priya should give to sam')
    if ((await next('sam', 2)) !== 'jordan') throw new Error('sam should give to jordan')
    if ((await next('jordan', 0)) !== 'priya') throw new Error('jordan should give to priya')
    // the organizer can't read anyone else's match afterwards
    await assertFails(getDoc(doc(as('sam'), 'groups', 'g1', 'positions', '0')))
    await assertFails(getDoc(doc(as('sam'), 'groups', 'g1', 'seats', 'jordan')))
  })

  it('works for a big group (within Firestore’s per-write rule limits)', async () => {
    const uids = ['sam', ...Array.from({ length: 11 }, (_, i) => `m${i}`)]
    await seedMembers(uids)
    await assertSucceeds(openAllBatch(as('sam'), uids).commit())
  })

  it('does not let anyone but the organizer seat people', async () => {
    await seedMembers(['sam', 'jordan', 'priya'])
    await assertFails(openAllBatch(as('jordan'), ['priya', 'sam', 'jordan']).commit())
  })

  it('rejects seating someone who is not in the group, or a wrong count', async () => {
    await seedMembers(['sam', 'jordan', 'priya'])
    await assertFails(openAllBatch(as('sam'), ['priya', 'sam', 'mallory']).commit())
    await assertFails(openAllBatch(as('sam'), ['priya', 'sam', 'jordan'], { drawnCount: 2 }).commit())
  })

  it('does not let the organizer add or change seats after opening', async () => {
    await seedMembers(['sam', 'jordan', 'priya'])
    await openAllBatch(as('sam'), ['priya', 'sam', 'jordan']).commit()
    await assertFails(setDoc(doc(as('sam'), 'groups', 'g1', 'seats', 'jordan'), { position: 0 }))
    await assertFails(setDoc(doc(as('sam'), 'groups', 'g1', 'positions', '0'), { uid: 'sam', name: 'Sam' }))
  })
})

describe('removing people', () => {
  // The same writes the app's removeMember() makes.
  function removeBatch(db, uid) {
    const b = writeBatch(db)
    b.update(doc(db, 'groups', 'g1'), { memberIds: arrayRemove(uid), memberCount: increment(-1) })
    b.delete(doc(db, 'groups', 'g1', 'members', uid))
    b.delete(doc(db, 'groups', 'g1', 'wishlists', uid))
    return b
  }

  async function seedThree() {
    await seedGroup()
    await joinBatch(as('jordan'), 'jordan', 'g1').commit()
    await joinBatch(as('priya'), 'priya', 'g1', 'Priya').commit()
    await setDoc(doc(as('jordan'), 'groups', 'g1', 'wishlists', 'jordan'), { wishes: ['Socks'] })
  }

  it('lets the organizer remove someone before the hat opens', async () => {
    await seedThree()
    await assertSucceeds(removeBatch(as('sam'), 'jordan').commit())
    const g = (await getDoc(doc(as('sam'), 'groups', 'g1'))).data()
    if (g.memberCount !== 2 || g.memberIds.includes('jordan')) throw new Error('jordan should be gone')
    // and they can join again with the code
    await assertSucceeds(joinBatch(as('jordan'), 'jordan', 'g1').commit())
  })

  it('does not let anyone else remove people, or the organizer remove themselves', async () => {
    await seedThree()
    await assertFails(removeBatch(as('priya'), 'jordan').commit())
    await assertFails(removeBatch(as('sam'), 'sam').commit())
  })

  it('rejects removing two people at once, or leaving their member entry behind', async () => {
    await seedThree()
    const db = as('sam')
    const two = writeBatch(db)
    two.update(doc(db, 'groups', 'g1'), { memberIds: ['sam'], memberCount: 1 })
    two.delete(doc(db, 'groups', 'g1', 'members', 'jordan'))
    two.delete(doc(db, 'groups', 'g1', 'members', 'priya'))
    await assertFails(two.commit())
    await assertFails(updateDoc(doc(db, 'groups', 'g1'), { memberIds: arrayRemove('jordan'), memberCount: increment(-1) }))
  })

  it('does not let the organizer remove anyone after the hat opens', async () => {
    await seedThree()
    await updateDoc(doc(as('sam'), 'groups', 'g1'), { status: 'drawn', drawnCount: 0, drawnAt: serverTimestamp() })
    await assertFails(removeBatch(as('sam'), 'jordan').commit())
  })
})

describe('remembering who has unwrapped their gift', () => {
  it('lets you mark and read your own, and nobody else see or change it', async () => {
    const mine = doc(as('sam'), 'users', 'sam', 'revealed', 'g1')
    await assertSucceeds(setDoc(mine, { at: serverTimestamp() }))
    await assertSucceeds(getDocs(collection(as('sam'), 'users', 'sam', 'revealed')))
    await assertFails(getDocs(collection(as('jordan'), 'users', 'sam', 'revealed')))
    await assertFails(setDoc(doc(as('jordan'), 'users', 'sam', 'revealed', 'g1'), { at: serverTimestamp() }))
    await assertFails(setDoc(mine, { at: serverTimestamp(), who: 'jordan' }))
  })
})

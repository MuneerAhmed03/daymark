import { ACTION } from '../../shared/constants.ts'
import { plan, shift, type Plan } from '../../shared/model.ts'
import { ticketService, type Tickets } from './tickets.ts'
import type { Store } from '../storage/store.ts'

export function seedSample(store: Store, { add, transition }: Tickets, today: string) {
  if (!store.initializeSample()) return
  for (const name of ['DSA', 'Study', 'Gym', 'Food', 'Personal', 'Social'])
    if (!store.areas().includes(name)) store.addArea(name)
  for (let offset = -6; offset < 0; offset++) {
    const { add, transition } = ticketService(store, today, () =>
      new Date(Date.now() + offset * 86400000).toISOString(),
    )
    const task = add(
      plan.parse({
        title: offset % 2 ? 'Review graph traversal' : 'Upper body workout',
        area: offset % 2 ? 'DSA' : 'Gym',
        date: shift(today, offset),
      }),
    )
    transition(task, { action: ACTION.start, version: 1 }, task.date)
    if (offset === -3) {
      transition(task, {
        action: ACTION.block,
        version: 2,
        note: 'Needed a worked example of BFS.',
        reason: 'Unclear next step',
      })
      transition(
        task,
        { action: ACTION.start, version: 3, note: 'Traced the example by hand.' },
        task.date,
      )
    }
    transition(task, {
      action: ACTION.done,
      version: task.version,
      evidence: offset % 2 ? 'Traversal notes' : 'Workout log',
      note: offset % 2 ? 'Can now trace the queue by hand.' : 'Finished all planned sets.',
    })
  }
  const make = (area: Plan['area'], title: string, next: string, time: string, goal = '', link = '') =>
    add(plan.parse({ title, area, date: today, next, time, goal, link }))
  const first = make('Food', 'Prep breakfast & lunch', 'Pack lunch for the day', '08:00')
  transition(first, { action: ACTION.start, version: 1 })
  transition(first, {
    action: ACTION.done,
    version: 2,
    evidence: 'Two meals prepared',
    note: 'Packed lunch before heading out.',
  })
  const active = make(
    'DSA',
    'Practice sliding window problems',
    'Trace the first example by hand.',
    '09:00',
    'Solve one problem and explain when to shrink the window.',
    'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
  )
  transition(active, { action: ACTION.start, version: 1 })
  make('Study', 'Read System Design · Chapter 4', 'Open the chapter on consistent hashing.', '11:00')
  make('Gym', 'Push day workout', 'Pack your gym bag and water bottle.', '17:30')
  make('Social', 'Dinner with friends', 'Confirm the reservation.', '20:00')
  make('Personal', 'Plan the week ahead', 'Pick one priority for each day.', '')
  for (const title of [
    'Look up a new recipe',
    'Renew library membership',
    'Check weekend hiking routes',
  ])
    add(plan.parse({ title }))
}

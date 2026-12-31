import { useEffect } from 'react'
import { useNavigate } from 'react-router'

import type { Dashboard } from '@/features/dashboard/types'
import { apiGet, ApiError } from '@/lib/api'
import { useSettings } from '@/lib/useSettings'

import { getPermission } from './permission'
import { deadlineReminder, interviewReminder, type Reminder } from './reminders'
import { isShown, rememberShown } from './shownReminders'

const INTERVAL_MS = 60 * 1000

/** Checks every minute whether a reminder is due, and shows it as a notification of the browser. */
export function ReminderWatch() {
  const navigate = useNavigate()
  const { settings, isPending, error } = useSettings()
  const isReady = !isPending && !error
  const { remindDeadline } = settings

  useEffect(() => {
    if (!isReady) return
    const controller = new AbortController()

    function show(reminder: Reminder) {
      if (isShown(reminder)) return
      rememberShown(reminder)
      // With the same tag, two tabs that check at the same moment still show only one.
      const notification = new Notification(reminder.title, { body: reminder.body, tag: reminder.key })
      notification.onclick = () => {
        window.focus()
        notification.close()
        void navigate(reminder.path)
      }
    }

    async function check() {
      if (getPermission() !== 'granted') return
      try {
        // It has the interviews that have not started, and the saved jobs whose deadline is near. Neither is archived.
        const dashboard = await apiGet<Dashboard>('/api/dashboard', controller.signal)
        if (controller.signal.aborted) return
        const now = new Date()
        const due = [
          ...dashboard.upcomingInterviews.map((interview) => interviewReminder(interview, now)),
          ...(remindDeadline ? dashboard.upcomingDeadlines.map((job) => deadlineReminder(job, now)) : []),
        ]
        due.forEach((reminder) => reminder && show(reminder))
      } catch (reason) {
        // The next check is soon, and the page says itself when the server cannot be reached.
        if (!controller.signal.aborted && !(reason instanceof ApiError)) throw reason
      }
    }

    void check()
    const timer = setInterval(() => void check(), INTERVAL_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [isReady, remindDeadline, navigate])

  return null
}

/** Whether this browser may show notifications. `default` means that it was not asked yet. */
export function getPermission(): NotificationPermission | 'unsupported' {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

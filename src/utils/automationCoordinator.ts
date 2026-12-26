export type AutomationType = 'copy_grades' | 'mandatory_grades'

type AutomationCloser = () => void

const registeredClosers = new Map<AutomationType, AutomationCloser>()

/**
 * Registers a cleanup/close callback for an automation action.
 * Avoids circular imports between automation stores and this coordinator.
 */
export function registerAutomationCloser(type: AutomationType, closer: AutomationCloser): void {
  registeredClosers.set(type, closer)
}

/**
 * Ensures strict mutual exclusion between automation actions.
 * When a new action is initiated, all other registered actions are closed and reset.
 */
export function stopAndCloseAllAutomations(except?: AutomationType): void {
  for (const [type, closer] of registeredClosers.entries()) {
    if (type !== except) {
      closer()
    }
  }
}

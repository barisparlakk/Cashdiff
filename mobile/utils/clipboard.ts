import Clipboard from '@react-native-clipboard/clipboard'

/** Copies text to the OS clipboard. Swallows errors on platforms/tests without native clipboard. */
export function copyToClipboard(text: string): boolean {
  try {
    Clipboard.setString(text)
    return true
  } catch {
    return false
  }
}

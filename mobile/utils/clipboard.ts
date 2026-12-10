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

/** Reads text from the OS clipboard, returning empty string when unavailable. */
export async function readFromClipboard(): Promise<string> {
  try {
    return (await Clipboard.getString()) ?? ''
  } catch {
    return ''
  }
}

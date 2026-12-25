import { StyleSheet } from 'react-native'

export const appStyles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#d6dbe1',
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  screen: {
    flex: 1,
    gap: 16,
    paddingHorizontal: 8,
  },
  stack: {
    gap: 8,
  },
  textDanger: {
    color: '#b3261e',
  },
  textSuccess: {
    color: '#1f8a5b',
  },
  title: {
    fontFamily: 'CashDiffSans-Medium',
    fontSize: 22,
  },
})

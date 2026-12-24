/** What to say about a text the server refused. The server decides, this only finds the words. */
export function textError(text: string, name: 'goal' | 'dare' | 'nickname', max: number): string {
  const trimmed = text.trim()
  if (!trimmed) return `Add a ${name}`
  // [...text] counts an emoji once, like the database does.
  if ([...trimmed].length > max) return `Use ${max} characters or fewer`
  // What is left: only invisible characters, or ones that could reverse the text around them.
  return 'Some characters can’t be used. Type it again.'
}

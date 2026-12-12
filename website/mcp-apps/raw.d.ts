/** Vite's ?raw imports, for the dev host: a file's text as a string. */
declare module "*?raw" {
  const text: string;
  export default text;
}

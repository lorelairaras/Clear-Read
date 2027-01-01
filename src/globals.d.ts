declare const __APP_VERSION__: string;
declare module 'virtual:licenses' {
  const packages: { name: string; version: string; license: string; text: string }[];
  export default packages;
}

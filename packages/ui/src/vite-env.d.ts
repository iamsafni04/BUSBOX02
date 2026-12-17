// Type declarations so TypeScript allows importing static image files in @busbox/ui.
declare module "*.png" {
  const src: string;
  export default src;
}

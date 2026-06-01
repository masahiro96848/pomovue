// wrangler の Text ルールで *.yaml を文字列として import するための宣言
declare module "*.yaml" {
  const content: string;
  export default content;
}

export function printHtml(title: string, bodyHtml: string) {
  const win = window.open('', '_blank', 'width=800,height=600')
  if (!win) return
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #222; }
  h1 { font-size: 18px; margin-bottom: 8px; }
  h2 { font-size: 15px; margin: 16px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #888; padding: 4px 8px; text-align: left; font-size: 13px; }
  th { background: #eee; }
  .right { text-align: right; }
  .total { font-weight: bold; font-size: 15px; margin-top: 10px; }
  .meta { color: #555; font-size: 12px; margin-bottom: 12px; }
  .signature { margin-top: 40px; display: flex; justify-content: space-between; }
  .signature div { border-top: 1px solid #222; width: 200px; text-align: center; padding-top: 4px; font-size: 12px; }
  @media print { body { padding: 0; } }
</style></head><body>${bodyHtml}
<script>window.onload=function(){window.print()}<\/script></body></html>`)
  win.document.close()
}

/** Gera planilha Excel no formato SpreadsheetML (.xls). */
export function toSpreadsheetMl(matrix: string[][], sheetName = "Relatorio"): string {
  const escapedName = sheetName.replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 31) || "Relatorio";

  const rowsXml = matrix
    .map((row, rowIndex) => {
      const cells = row
        .map((cell) => {
          const value = escapeXml(cell ?? "");
          const isNumber =
            rowIndex > 0 && value !== "" && /^-?\d+(\.\d+)?$/.test(value);
          if (isNumber) {
            return `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${value}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Worksheet ss:Name="${escapedName}">
  <Table>${rowsXml}</Table>
 </Worksheet>
</Workbook>`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PDFParse } from 'pdf-parse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pdfPath = path.join(__dirname, '../../data/estatuto.pdf');
const outputPath = path.join(__dirname, '../../data/estatuto.txt');

async function extraerTextoEstatuto() {
  try {
    console.log('Leyendo el archivo estatuto.pdf...');

    if (!fs.existsSync(pdfPath)) {
      console.error(' Error: No se encontró el archivo data/estatuto.pdf');
      console.error('Descarga el PDF oficial y guárdalo en la carpeta data/ con el nombre estatuto.pdf');
      process.exit(1);
    }

    const dataBuffer = fs.readFileSync(pdfPath);
    const parser = new PDFParse({ data: dataBuffer });
    const result = await parser.getText();
    await parser.destroy();

    const textoLimpio = result.text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    fs.writeFileSync(outputPath, textoLimpio, 'utf-8');
    console.log('¡Éxito! Texto extraído y guardado en data/estatuto.txt');
    console.log(`Total de caracteres extraídos: ${textoLimpio.length}`);
  } catch (error) {
    console.error('Error al procesar el PDF:', error.message);
  }
}

extraerTextoEstatuto();
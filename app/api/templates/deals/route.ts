import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const filePath = path.join(process.cwd(), 'public', 'templates', 'deals_template.xls');
  
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Template not found' }, { status: 404 });
  }

  const fileBuffer = fs.readFileSync(filePath);
  
  return new NextResponse(fileBuffer, {
    headers: {
      'Content-Type': 'application/vnd.ms-excel',
      'Content-Disposition': 'attachment; filename="deals_template.xls"',
      'Content-Length': fileBuffer.length.toString(),
    },
  });
}

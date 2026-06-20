import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Membaca body request dari client
    let requestBody;
    try {
      requestBody = await request.json();
    } catch {
      requestBody = {};
    }

    const apiUrl = 'https://kyuu2nd.dev/api/alight-motion/am-send';

    // Log data untuk membantu debug, pastikan data yang ditransfer lengkap
    console.log('Sending activation trigger to internal API:', requestBody);

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const status = res.status;
      let errorMsg = 'Server error, coba beberapa saat lagi';
      
      if (status === 400) {
        errorMsg = 'Key tidak ditemukan atau parameter tidak lengkap';
      } else if (status === 401) {
        errorMsg = 'Key kadaluarsa';
      } else if (status === 403) {
        errorMsg = 'Akses ditolak';
      } else if (status === 500) {
        errorMsg = 'Server error, coba beberapa saat lagi';
      }

      return NextResponse.json({ error: errorMsg }, { status });
    }

    let data;
    try {
      data = await res.json();
    } catch {
      data = { success: true, message: 'Aktivasi berhasil dikirim!' };
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Send API Error:', err);
    return NextResponse.json(
      { error: 'Periksa koneksi internet' },
      { status: 503 }
    );
  }
}

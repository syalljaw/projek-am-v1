import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const device = searchParams.get('device');
    const key = searchParams.get('key');

    if (!device || !key) {
      return NextResponse.json(
        { error: 'Device ID dan Key Premium wajib diisi.' },
        { status: 400 }
      );
    }

    const apiUrl = `https://kyuu2nd.dev/api/alight-motion/am-verif?device=${encodeURIComponent(device)}&key=${encodeURIComponent(key)}`;
    
    // Panggil API internal menggunakan fetch server-side
    const res = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    // Jika response error dari server internal, adaptasikan pesan error sesuai spek
    if (!res.ok) {
      const status = res.status;
      let errorMsg = 'Server error, coba beberapa saat lagi';
      
      if (status === 400) {
        errorMsg = 'Key tidak ditemukan';
      } else if (status === 401) {
        errorMsg = 'Key kadaluarsa';
      } else if (status === 403) {
        errorMsg = 'Akses ditolak';
      } else if (status === 500) {
        errorMsg = 'Server error, coba beberapa saat lagi';
      }

      return NextResponse.json({ error: errorMsg }, { status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    console.error('Verif API Error:', err);
    return NextResponse.json(
      { error: 'Periksa koneksi internet' },
      { status: 503 }
    );
  }
}

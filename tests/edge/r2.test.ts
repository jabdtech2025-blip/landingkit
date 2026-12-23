// Uji tanda tangan SigV4 terhadap contoh resmi AWS ("Authenticating Requests: Using Query Parameters")
import { presign } from '../../supabase/functions/_shared/r2.ts'
const url = await presign(
  { endpoint: 'https://s3.amazonaws.com', bucket: 'examplebucket', accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', region: 'us-east-1', pathStyle: false },
  'GET', 'test.txt', { expires: 86400, date: new Date('2013-05-24T00:00:00Z') },
)
const want = 'aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'
const got = new URL(url).searchParams.get('X-Amz-Signature')
if (got !== want) { console.error('✗ SigV4 tidak cocok', got); process.exit(1) }
console.log('✓ tanda tangan R2/S3 sesuai contoh resmi AWS')

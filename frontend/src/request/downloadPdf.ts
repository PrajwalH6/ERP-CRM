import axios from 'axios';
import { notification } from 'antd';
import { DOWNLOAD_BASE_URL } from '@/config/serverApiConfig';
import storePersist from '@/redux/storePersist';

export async function downloadPdf(entity: string, id: string) {
  const auth = storePersist.get('auth') as { current?: { token?: string } } | undefined;
  const filename = entity + '-' + id + '.pdf';
  try {
    const response = await axios.get<Blob>(DOWNLOAD_BASE_URL + entity + '/' + filename, {
      responseType: 'blob',
      headers: { Authorization: 'Bearer ' + (auth?.current?.token ?? '') },
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    notification.error({ message: 'Could not download PDF' });
  }
}

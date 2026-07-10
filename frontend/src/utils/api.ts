const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export function getAuthToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('ats_token');
  }
  return null;
}

export function setAuthToken(token: string | null) {
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem('ats_token', token);
    } else {
      localStorage.removeItem('ats_token');
    }
  }
}

async function request(path: string, options: RequestInit = {}) {
  const token = getAuthToken();
  
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong.');
  }

  return data;
}

export const api = {
  get(path: string) {
    return request(path, {
      method: 'GET'
    });
  },

  post(path: string, body: any) {
    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    return request(path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
  },

  postMultipart(path: string, formData: FormData) {
    // Note: Do not set Content-Type header when uploading FormData, 
    // the browser will automatically set the correct boundary header.
    return request(path, {
      method: 'POST',
      body: formData
    });
  },

  put(path: string, body: any) {
    const headers = new Headers();
    headers.set('Content-Type', 'application/json');
    return request(path, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
    });
  },

  delete(path: string) {
    return request(path, {
      method: 'DELETE'
    });
  }
};
export { API_URL };

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import { getApiBase } from './client';

const uploadToEndpoint = async (endpoint: string, uri: string, mimeType?: string): Promise<{ url: string }> => {
  const token = await AsyncStorage.getItem('token');
  const cacheUri = FileSystem.cacheDirectory + `upload_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await FileSystem.copyAsync({ from: uri, to: cacheUri });
  try {
    const res = await FileSystem.uploadAsync(`${getApiBase()}${endpoint}`, cacheUri, {
      httpMethod: 'POST',
      fieldName: 'file',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      mimeType: mimeType || 'image/jpeg',
    });
    if (res.status !== 200) {
      throw new Error(res.body || 'Upload failed');
    }
    return JSON.parse(res.body);
  } finally {
    FileSystem.deleteAsync(cacheUri, { idempotent: true }).catch(() => {});
  }
};

export const uploadApi = {
  uploadAvatar: (uri: string, mimeType?: string) =>
    uploadToEndpoint('/api/upload/avatar', uri, mimeType),
  uploadImage: (uri: string, mimeType?: string) =>
    uploadToEndpoint('/api/upload/image', uri, mimeType),
};

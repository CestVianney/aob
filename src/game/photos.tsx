// The player's own photos (e.g. their painted miniatures), per Spearhead and per unit.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import { t } from '../i18n';

const STORAGE_KEY = 'spearhead-photos-v1';

export const spearheadPhotoKey = (id: string) => `sh:${id}`;
export const unitPhotoKey = (id: string) => `unit:${id}`;

type Source = 'camera' | 'library';

interface Ctx {
  photos: Record<string, string>;
  pickPhoto: (key: string, source: Source) => Promise<void>;
  removePhoto: (key: string) => void;
}

const PhotosContext = createContext<Ctx | null>(null);

function deleteFile(uri: string | undefined) {
  if (!uri || Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
}

/** Keeps a copy in the app's documents folder: picker results live in a cache that can be cleared. */
async function persist(asset: ImagePicker.ImagePickerAsset, key: string) {
  if (Platform.OS === 'web') {
    // No file system on web: keep a small data URI instead.
    return asset.base64 ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}` : asset.uri;
  }
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create();
  const dest = new File(dir, `${key.replace(/[^a-z0-9-]/gi, '_')}-${Date.now()}.jpg`);
  await new File(asset.uri).copy(dest);
  return dest.uri;
}

export function PhotosProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setPhotos(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(photos)).catch(() => {});
  }, [photos, loaded]);

  const pickPhoto = async (key: string, source: Source) => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(t('Camera'), t('Camera access was refused. You can allow it in the phone settings.'));
          return;
        }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: Platform.OS === 'web' ? 0.4 : 0.7,
        base64: Platform.OS === 'web',
      };
      const result =
        source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets[0]) return;
      const uri = await persist(result.assets[0], key);
      setPhotos((p) => {
        deleteFile(p[key]);
        return { ...p, [key]: uri };
      });
    } catch (e) {
      Alert.alert(t('Photo'), t('Couldn’t add the photo ({error}).', { error: e instanceof Error ? e.message : String(e) }));
    }
  };

  const removePhoto = (key: string) =>
    setPhotos((p) => {
      deleteFile(p[key]);
      const { [key]: _, ...rest } = p;
      return rest;
    });

  return <PhotosContext.Provider value={{ photos, pickPhoto, removePhoto }}>{children}</PhotosContext.Provider>;
}

export function usePhotos() {
  const ctx = useContext(PhotosContext);
  if (!ctx) throw new Error('usePhotos must be used inside PhotosProvider');
  return ctx;
}

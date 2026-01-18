
import { RadioStation } from '../types';
import { RADIO_BROWSER_MIRRORS } from '../constants';

const CACHE_KEY_PREFIX = 'streamflow_station_cache_v12_hq_'; 
const CACHE_TTL_MINUTES = 30;

interface CacheEntry {
    data: RadioStation[];
    timestamp: number; 
}

const HARDCODED_STATIONS: RadioStation[] = [
    {
        changeuuid: 'nature-radio-rain-hq',
        stationuuid: 'nature-radio-rain-hq',
        name: 'Nature Radio Rain (HQ)',
        url: 'https://cdn.pixabay.com/download/audio/2022/07/04/audio_3d69af9730.mp3',
        url_resolved: 'https://cdn.pixabay.com/download/audio/2022/07/04/audio_3d69af9730.mp3',
        homepage: 'https://zeno.fm/radio/nature-radio-rain/',
        favicon: 'https://d3403e54c2.clvaw-cdnwnd.com/5e297b47565c697c4596102607590202/200000033-2592525926/nature-radio-logo-2.png',
        tags: 'nature,rain,ambient,sleep,relaxation',
        country: 'Global',
        state: '',
        language: 'English',
        votes: 1000000, 
        codec: 'MP3',
        bitrate: 192 
    }
];

const HARDCODED_ISLAMIC: RadioStation[] = [
    {
        changeuuid: 'mohammed-ayyub-001',
        stationuuid: 'mohammed-ayyub-001',
        name: '..mohammed_ayyub',
        url: 'https://backup.qurango.net/radio/mohammed_ayyub',
        url_resolved: 'https://backup.qurango.net/radio/mohammed_ayyub',
        homepage: '',
        favicon: '',
        tags: 'islamic,quran',
        country: 'Saudi Arabia',
        state: '',
        language: 'Arabic',
        votes: 85000,
        codec: 'MP3',
        bitrate: 128
    },
    {
        changeuuid: 'tarateel-quran-001',
        stationuuid: 'tarateel-quran-001',
        name: '. quran',
        url: 'https://backup.qurango.net/radio/tarateel',
        url_resolved: 'https://backup.qurango.net/radio/tarateel',
        homepage: '',
        favicon: '',
        tags: 'islamic,quran',
        country: 'Saudi Arabia',
        state: '',
        language: 'Arabic',
        votes: 80000,
        codec: 'MP3',
        bitrate: 128
    }
];

const WORLD_MUSIC_TAGS = ['vietnamese', 'vietnam', 'japanese', 'russian', 'spanish', 'italian', 'french', 'kazakh', 'kyrgyz', 'kavkaz', 'oriental', 'chinese'];

const getFromCache = (key: string): RadioStation[] | null => {
    try {
        const cached = localStorage.getItem(CACHE_KEY_PREFIX + key);
        if (cached) {
            const entry: CacheEntry = JSON.parse(cached);
            const now = Date.now();
            if (now - entry.timestamp < CACHE_TTL_MINUTES * 60 * 1000) {
                return entry.data;
            }
            localStorage.removeItem(CACHE_KEY_PREFIX + key);
        }
    } catch (e) {
        localStorage.removeItem(CACHE_KEY_PREFIX + key);
    }
    return null;
};

const setToCache = (key: string, data: RadioStation[]) => {
    try {
        const entry: CacheEntry = { data, timestamp: Date.now() };
        localStorage.setItem(CACHE_KEY_PREFIX + key, JSON.stringify(entry));
    } catch (e) {}
};

const promiseAny = <T>(promises: Promise<T>[]): Promise<T> => {
    return new Promise((resolve, reject) => {
        let rejectedCount = 0;
        const errors: any[] = [];
        if (promises.length === 0) {
            return reject(new Error("No promises provided"));
        }
        promises.forEach((p, i) => {
            p.then(resolve).catch(err => {
                errors[i] = err;
                rejectedCount++;
                if (rejectedCount === promises.length) {
                    reject(new Error("All mirrors failed"));
                }
            });
        });
    });
};

const fetchAcrossMirrorsFast = async (path: string, urlParams: string): Promise<RadioStation[]> => {
    const query = urlParams ? `?${urlParams}` : '';
    
    const fetchPromises = RADIO_BROWSER_MIRRORS.map(async (baseUrl) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000); 

        try {
            const response = await fetch(`${baseUrl}/${path}${query}`, {
                mode: 'cors',
                signal: controller.signal,
                headers: { 'Accept': 'application/json' }
            });
            clearTimeout(timeoutId);
            if (!response.ok) throw new Error('Mirror status not OK');
            return await response.json();
        } catch (err) {
            clearTimeout(timeoutId);
            throw err;
        }
    });

    try {
        return await promiseAny(fetchPromises);
    } catch (e) {
        throw new Error("Station source unavailable");
    }
};

const filterStations = (data: RadioStation[], currentTag?: string) => {
    if (!Array.isArray(data)) return [];
    
    const uniqueStations = new Map();
    const len = data.length;

    for (let i = 0; i < len; i++) {
      const station = data[i];
      if (!station || !station.url_resolved) continue;
      if (station.bitrate > 0 && station.bitrate < 128) continue;
      
      const url = station.url_resolved;
      if (url.charCodeAt(4) !== 115) continue; 
      
      const codec = (station.codec || '').toLowerCase();
      const isBrowserCompatible = 
        codec.includes('mp3') || 
        codec.includes('aac') || 
        url.includes('.mp3') || 
        url.includes('.aac') ||
        codec === '';

      if (isBrowserCompatible) {
        const existing = uniqueStations.get(station.name);
        if (!existing || station.votes > existing.votes) {
            uniqueStations.set(station.name, station);
        }
      }
    }

    return Array.from(uniqueStations.values())
        .sort((a: any, b: any) => b.bitrate - a.bitrate || b.votes - a.votes) as RadioStation[];
};

export const fetchStationsByTag = async (tag: string, limit: number = 30): Promise<RadioStation[]> => {
  let lowerTag = tag.toLowerCase();
  
  if (lowerTag === 'islamic' || lowerTag === 'muslim') {
      return HARDCODED_ISLAMIC;
  }

  if (lowerTag === 'vietnamese') {
      lowerTag = 'vietnam';
  }

  // Era mappings for better results
  if (lowerTag === '10s') lowerTag = '2010s';
  if (lowerTag === '20s') lowerTag = '2020s';

  const cacheKey = `tag_v12_hq_${lowerTag}_l${limit}`;
  const cachedData = getFromCache(cacheKey);
  if (cachedData) return cachedData;

  try {
    let data: RadioStation[] = [];
    const urlParams = `limit=${limit * 4}&order=votes&reverse=true&hidebroken=true&bitrateMin=128`;

    data = await fetchAcrossMirrorsFast(`bytag/${lowerTag}`, urlParams);
    
    let result = filterStations(data, lowerTag).slice(0, limit);
    
    if (result.length > 0) {
        setToCache(cacheKey, result);
    }
    return result;
  } catch (error) {
    return [];
  }
};

export const fetchStationsByUuids = async (uuids: string[]): Promise<RadioStation[]> => {
    if (uuids.length === 0) return [];
    const cacheKey = `uuids_v12_hq_${uuids.sort().join('_')}`;
    const cachedData = getFromCache(cacheKey);
    if (cachedData) return cachedData;

    try {
        const fetchPromises = uuids.slice(0, 15).map(uuid => 
            fetchAcrossMirrorsFast(`byuuid/${uuid}`, '')
        );
        const results = await Promise.all(fetchPromises);
        const result = filterStations(results.flat());
        setToCache(cacheKey, result);
        return result;
    } catch (error) {
        return [];
    }
};

import React, { useState, useEffect, useRef } from 'react';
import {
  Text, View, StyleSheet, TouchableOpacity,
  SafeAreaView, ScrollView, Animated
} from 'react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://zqkyqxnsmcwncqbrxnvl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wWaHzIQQu1zdMSSagKryZA_qHGihqja';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default function App() {
  const [recording, setRecording] = useState(null);
  const [status, setStatus] = useState('Tap the lion');
  const [seconds, setSeconds] = useState(0);
  const [sounds, setSounds] = useState([]);
  const [playingIndex, setPlayingIndex] = useState(null);
  const soundObjects = useRef({});
  const timerRef = useRef(null);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (recording) {
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.12, duration: 600, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      clearInterval(timerRef.current);
      pulse.stopAnimation();
      Animated.timing(pulse, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    }
    return () => clearInterval(timerRef.current);
  }, [recording]);

  const formatTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  async function toggleRecording() {
    if (recording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  }

  async function startRecording() {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) { setStatus('Microphone permission denied'); return; }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const { recording } = await Audio.Recording.createAsync({
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 44100,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        isMeteringEnabled: true,
      });
      setRecording(recording);
      setSeconds(0);
      setStatus('Recording...');
    } catch (err) {
      setStatus('Could not start recording');
    }
  }

  async function stopRecording() {
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      const dur = formatTime(seconds);
      setRecording(null);
      setStatus('Saving...');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const fileName = `nirvaan-${Date.now()}.m4a`;
      const response = await fetch(uri);
      const blob = await response.blob();
      const { error } = await supabase.storage
        .from('baby-sounds')
        .upload(fileName, blob, { contentType: 'audio/m4a' });

      const newSound = {
        uri,
        fileName,
        duration: dur,
        time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        saved: !error,
      };
      setSounds(prev => [newSound, ...prev]);
      setStatus(error ? 'Saved locally' : 'Saved ✓');
      setTimeout(() => setStatus('Tap the lion'), 2000);
    } catch (err) {
      setStatus('Error saving');
      setRecording(null);
    }
  }

  async function playSound(index, uri) {
    try {
      if (playingIndex === index) {
        await soundObjects.current[index]?.stopAsync();
        setPlayingIndex(null);
        return;
      }
      if (playingIndex !== null) {
        await soundObjects.current[playingIndex]?.stopAsync();
      }
      const { sound } = await Audio.Sound.createAsync({ uri });
      soundObjects.current[index] = sound;
      setPlayingIndex(index);
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate(s => {
        if (s.didJustFinish) setPlayingIndex(null);
      });
    } catch (err) {
      setPlayingIndex(null);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Nirvaan's Sounds</Text>

      <View style={styles.lionWrap}>
        <TouchableOpacity onPress={toggleRecording} activeOpacity={0.85}>
          <Animated.View style={[styles.lionButton, recording && styles.lionActive, { transform: [{ scale: pulse }] }]}>
            <Text style={styles.lionEmoji}>🦁</Text>
          </Animated.View>
        </TouchableOpacity>
        <Text style={[styles.status, recording && styles.statusRec]}>
          {recording ? `● ${formatTime(seconds)}` : status}
        </Text>
      </View>

      {sounds.length > 0 && (
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {sounds.map((s, i) => (
            <View key={i} style={styles.item}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTime}>{s.time}</Text>
                <Text style={styles.itemDur}>{s.duration}</Text>
                {s.saved && <Text style={styles.itemCloud}>☁️</Text>}
              </View>
              <TouchableOpacity style={styles.playBtn} onPress={() => playSound(i, s.uri)}>
                <Text style={styles.playIcon}>{playingIndex === i ? '⏹' : '▶'}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {sounds.length === 0 && (
        <Text style={styles.empty}>Nirvaan's sounds will appear here</Text>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F0',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5D4037',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 32,
    letterSpacing: 0.5,
  },
  lionWrap: {
    alignItems: 'center',
    marginBottom: 36,
  },
  lionButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFF3E0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#F5A623',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  lionActive: {
    backgroundColor: '#FFE0B2',
    shadowOpacity: 0.5,
  },
  lionEmoji: {
    fontSize: 52,
  },
  status: {
    marginTop: 12,
    fontSize: 13,
    color: '#A08070',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  statusRec: {
    color: '#E53935',
    fontWeight: '700',
  },
  list: {
    flex: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  itemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5D4037',
  },
  itemDur: {
    fontSize: 12,
    color: '#A08070',
  },
  itemCloud: {
    fontSize: 12,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF3E0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    fontSize: 14,
    color: '#F5A623',
  },
  empty: {
    textAlign: 'center',
    color: '#C4A882',
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: 20,
  },
});


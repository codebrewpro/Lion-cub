import React, { useState } from 'react';
import { Text, View, StyleSheet, TouchableOpacity, SafeAreaView } from 'react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://zqkyqxnsmcwncqbrxnvl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wWaHzIQQu1zdMSSagKryZA_qHGihqja';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default function App() {
  const [recording, setRecording] = useState(null);
    const [status, setStatus] = useState('Tap the lion to record');

      async function startRecording() {
          try {
                await Audio.requestPermissionsAsync();
                      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                                  const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
                                        setRecording(recording);
                                              setStatus('Recording...');
                                                  } catch (err) {
                                                        setStatus('Failed to start');
                                                            }
                                                              }

                                                                async function stopRecording() {
                                                                    await recording.stopAndUnloadAsync();
                                                                        const uri = recording.getURI();
                                                                            setRecording(null);
                                                                                setStatus('Saving to cloud...');
                                                                                    const fileName = `nirvaan-${Date.now()}.m4a`;
                                                                                        const response = await fetch(uri);
                                                                                            const blob = await response.blob();
                                                                                                const { error } = await supabase.storage.from('baby-sounds').upload(fileName, blob, { contentType: 'audio/m4a' });
                                                                                                    if (error) {
                                                                                                          setStatus('Saved locally');
                                                                                                              } else {
                                                                                                                    setStatus('Saved to Lion Vault! 🦁');
                                                                                                                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                                                                                                                              }
                                                                                                                                }

                                                                                                                                  return (
                                                                                                                                      <SafeAreaView style={styles.container}>
                                                                                                                                            <View style={styles.header}>
                                                                                                                                                    <Text style={styles.lion}>🦁</Text>
                                                                                                                                                            <Text style={styles.title}>Nirvaan's Sounds</Text>
                                                                                                                                                                  </View>
                                                                                                                                                                        <View style={styles.card}>
                                                                                                                                                                                <Text style={styles.status}>{status}</Text>
                                                                                                                                                                                        <TouchableOpacity
                                                                                                                                                                                                  style={[styles.button, recording ? styles.stop : styles.start]}
                                                                                                                                                                                                            onPress={recording ? stopRecording : startRecording}>
                                                                                                                                                                                                                      <Text style={styles.buttonText}>{recording ? '⏹ STOP' : '🎙️ RECORD'}</Text>
                                                                                                                                                                                                                              </TouchableOpacity>
                                                                                                                                                                                                                                    </View>
                                                                                                                                                                                                                                        </SafeAreaView>
                                                                                                                                                                                                                                          );
                                                                                                                                                                                                                                          }

                                                                                                                                                                                                                                          const styles = StyleSheet.create({
                                                                                                                                                                                                                                            container: { flex: 1, backgroundColor: '#FFF8F0' },
                                                                                                                                                                                                                                              header: { alignItems: 'center', paddingTop: 60 },
                                                                                                                                                                                                                                                lion: { fontSize: 80 },
                                                                                                                                                                                                                                                  title: { fontSize: 24, fontWeight: 'bold', color: '#D35400', marginTop: 8 },
                                                                                                                                                                                                                                                    card: { flex: 1, justifyContent: 'center', alignItems: 'center' },
                                                                                                                                                                                                                                                      status: { fontSize: 16, color: '#5D4037', marginBottom: 30, textAlign: 'center' },
                                                                                                                                                                                                                                                        button: { width: 160, height: 160, borderRadius: 80, justifyContent: 'center', alignItems: 'center', elevation: 8 },
                                                                                                                                                                                                                                                          start: { backgroundColor: '#FF8A65' },
                                                                                                                                                                                                                                                            stop: { backgroundColor: '#C0392B' },
                                                                                                                                                                                                                                                              buttonText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
                                                                                                                                                                                                                                                              });
                                                                                                                                                                                                                                                              
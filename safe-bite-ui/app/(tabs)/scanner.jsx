/*Olwethu Mtwazi
Student Number: 230036937
 Scanner Screen*/

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/services/supabaseClient';

const OFF_URL = 'https://world.openfoodfacts.org/api/v2/product';

const lookupOpenFoodFacts = async (barcode) => {
  const response = await fetch(
    `${OFF_URL}/${barcode}.json?fields=product_name,generic_name,brands,ingredients_text,image_front_url,image_url`,
    { headers: { 'User-Agent': 'SafeBite/1.0 (student project)' } }
  );
  if (!response.ok) return null;

  const json = await response.json();
  const p = json?.product;
  if (json?.status !== 1 || !p) return null;

  const name = p.product_name || p.generic_name;
  if (!name) return null;

  return {
    barcode,
    name: name.trim(),
    brand: p.brands ? p.brands.split(',')[0].trim() : null,
    ingredients: p.ingredients_text || null,
    image_url: p.image_front_url || p.image_url || null,
  };
};

export default function Scanner() {
  const router = useRouter();
  const cameraRef = useRef(null);

  const [manualCode, setManualCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Align barcode within the frame');

  // Reset scan state when coming back to this tab
  useFocusEffect(
    useCallback(() => {
      setScanned(false);
      setStatusMessage('Align barcode within the frame');
    }, [])
  );

  // Give the user a helpful nudge if auto-scan hasn't picked up a curved/glare barcode
  useEffect(() => {
    if (!permission?.granted || scanned || loading || capturing) return;

    const timer = setTimeout(() => {
      setStatusMessage(
        'Struggling to read? Flatten the label, tap Capture, or type the code below.'
      );
    }, 4000);

    return () => clearTimeout(timer);
  }, [permission?.granted, scanned, loading, capturing]);

  const processBarcode = async (barcodeToProcess) => {
    const barcode = barcodeToProcess.trim();
    if (!barcode) return;

    setLoading(true);
    setStatusMessage('Looking up product...');
    try {
      const { data: existing, error } = await supabase
        .from('food_product')
        .select('*')
        .eq('barcode', barcode)
        .maybeSingle();

      if (error) throw error;

      let food = existing;

      if (!food) {
        let found = null;
        try {
          found = await lookupOpenFoodFacts(barcode);
        } catch {
          setStatusMessage('Offline — couldn’t reach product database.');
          Alert.alert(
            'No connection',
            "Couldn't reach the online product database. Check your connection and try again."
          );
          setLoading(false);
          setScanned(false);
          return;
        }

        if (!found) {
          setStatusMessage('Barcode not in database — try manual entry or report it.');
          Alert.alert(
            'Not found',
            "We couldn't find that barcode in SafeBite or the online database yet."
          );
          setLoading(false);
          setScanned(false);
          return;
        }

        const { data: saved, error: saveErr } = await supabase
          .from('food_product')
          .insert([found])
          .select()
          .single();

        if (saveErr) {
          setStatusMessage('Found product, but saving failed.');
          Alert.alert('Found it, but could not save it', saveErr.message);
          setLoading(false);
          setScanned(false);
          return;
        }

        food = saved;
      }

      router.push({
        pathname: '/product',
        params: { food: JSON.stringify(food) },
      });
    } catch (err) {
      setStatusMessage('Lookup failed — try again.');
      Alert.alert('Error', err.message || 'Could not look up that product');
      setScanned(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (!manualCode.trim()) {
      Alert.alert('Enter a barcode', 'Please type or scan a barcode first.');
      return;
    }
    processBarcode(manualCode);
  };

  const handleBarCodeScanned = ({ data }) => {
    if (scanned || loading || capturing) return;
    setScanned(true);
    processBarcode(data);
  };

  // Manual capture button: confirms the camera attempt and gives clear feedback
  const handleManualCapture = async () => {
    if (loading || capturing) return;

    if (scanned) {
      setScanned(false);
      setStatusMessage('Retrying scan — hold steady over the barcode.');
      return;
    }

    if (!cameraRef.current) return;

    setCapturing(true);
    setStatusMessage('Checking frame for barcode...');
    try {
      await cameraRef.current.takePictureAsync({ quality: 0.3, skipProcessing: true });

      // If onBarcodeScanned didn't fire during capture, surface clear feedback
      if (!scanned) {
        setStatusMessage(
          'No barcode detected (common on curved cans/bottles). Try another angle or type it below.'
        );
        Alert.alert(
          'Barcode not detected',
          "Auto-scan couldn't read a barcode in that shot. Try flattening the packaging, adjusting distance, or entering the numbers manually."
        );
      }
    } catch {
      setStatusMessage('Couldn’t capture frame — try manual entry below.');
      Alert.alert('Capture failed', 'Unable to capture from camera. Try typing the barcode.');
    } finally {
      setCapturing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <Text style={styles.headerTitle}>Scan barcode</Text>

      <View style={styles.scannerFrame}>
        {permission && permission.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFillObject}
            facing="back"
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
            }}
          >
            <View style={styles.gridContainer}>
              {Array.from({ length: 120 }).map((_, index) => (
                <View key={index} style={styles.dot} />
              ))}
            </View>
          </CameraView>
        ) : (
          <View style={[styles.gridContainer, styles.permissionBox]}>
            <Text style={styles.permText}>Camera access required for live scanning</Text>
            <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
              <Text style={styles.permBtnText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Text style={styles.subText}>{statusMessage}</Text>

      {permission?.granted && (
        <TouchableOpacity
          style={[styles.captureBtn, (loading || capturing) && { opacity: 0.7 }]}
          onPress={handleManualCapture}
          disabled={loading || capturing}
          activeOpacity={0.85}
        >
          {capturing ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="camera-outline" size={18} color="#fff" />
              <Text style={styles.captureBtnText}>
                {scanned ? 'Scan again' : 'Capture / Check barcode'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      <View style={styles.manualCard}>
        <Text style={styles.manualLabel}>Or enter manually</Text>
        <View style={styles.inputRow}>
          <TextInput
            placeholder="e.g. 6001007051044"
            placeholderTextColor="#889"
            value={manualCode}
            onChangeText={setManualCode}
            style={styles.input}
            keyboardType="numeric"
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.searchBtnText}>Search</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 40,
    paddingBottom: 20,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 10,
  },
  scannerFrame: {
    width: '85%',
    height: '42%',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#111',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'space-between',
    width: '100%',
    height: '100%',
    padding: 10,
  },
  dot: {
    width: 3,
    height: 3,
    backgroundColor: '#ffffff',
    borderRadius: 1.5,
    margin: 8,
    opacity: 0.8,
  },
  permissionBox: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  permBtn: {
    backgroundColor: '#18794e',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  permBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  subText: {
    color: '#ffffff',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginBottom: 6,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1f2937',
    borderWidth: 1,
    borderColor: '#4b5563',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    marginBottom: 8,
  },
  captureBtnText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  manualCard: {
    backgroundColor: '#f2f2f2',
    borderRadius: 24,
    width: '88%',
    padding: 16,
    marginBottom: 20,
  },
  manualLabel: {
    color: '#333333',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#e6f2eb',
    borderRadius: 18,
    height: 40,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#000000',
  },
  searchBtn: {
    backgroundColor: '#18794e',
    borderRadius: 18,
    paddingHorizontal: 22,
    paddingVertical: 10,
    minWidth: 76,
    alignItems: 'center',
  },
  searchBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
});

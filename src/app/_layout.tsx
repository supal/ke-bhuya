// One file per weight: importing the package's index would bundle every weight.
import { BalooDa2_700Bold } from '@expo-google-fonts/baloo-da-2/700Bold';
import { BalooDa2_800ExtraBold } from '@expo-google-fonts/baloo-da-2/800ExtraBold';
import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { NotoSansBengali_500Medium } from '@expo-google-fonts/noto-sans-bengali/500Medium';
import { NotoSansBengali_600SemiBold } from '@expo-google-fonts/noto-sans-bengali/600SemiBold';
import { NotoSansBengali_700Bold } from '@expo-google-fonts/noto-sans-bengali/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GameProvider, useGame } from '@/game/GameContext';
import { CharadesProvider } from '@/game/charades/CharadesContext';
import { NumberProvider } from '@/game/number/NumberContext';
import { RajaProvider } from '@/game/raja/RajaContext';
import { TrainProvider } from '@/game/train/TrainContext';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootStack() {
  const { ready } = useGame();
  const [fontsLoaded, fontError] = useFonts({
    BalooDa2_700Bold,
    BalooDa2_800ExtraBold,
    NotoSansBengali_400Regular,
    NotoSansBengali_500Medium,
    NotoSansBengali_600SemiBold,
    NotoSansBengali_700Bold,
  });
  const loaded = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="imposter/setup" />
      <Stack.Screen name="imposter/play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="raja/setup" />
      <Stack.Screen name="raja/play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="charades/setup" />
      <Stack.Screen name="charades/play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="number/setup" />
      <Stack.Screen name="number/play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="train/setup" />
      <Stack.Screen name="train/play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="how-to-play" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GameProvider>
        <RajaProvider>
          <CharadesProvider>
            <NumberProvider>
              <TrainProvider>
                <StatusBar style="dark" />
                <RootStack />
              </TrainProvider>
            </NumberProvider>
          </CharadesProvider>
        </RajaProvider>
      </GameProvider>
    </SafeAreaProvider>
  );
}

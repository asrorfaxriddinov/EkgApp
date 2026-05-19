// DualJoystickZone.tsx
import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';

const SCREEN_W = Dimensions.get('window').width;
const JOY_LIMIT = 80;
console.log(SCREEN_W)
type TouchData = { startX: number; startY: number; side: 'left' | 'right' };

type JoyCfg = {
  upLabel: string;    upVal: number;
  downLabel: string;  downVal: number;
  leftLabel: string;  leftVal: number;
  rightLabel: string; rightVal: number;
  sendFn: (v: number) => Promise<void>;
};

type JoystickVisualProps = {
  animXY: Animated.ValueXY;
  dir: string;
  cfg: JoyCfg;
  side: 'left' | 'right';
};

// Joystick vizual qismi
function JoystickVisual({ animXY, dir, cfg, side }: JoystickVisualProps) {
  const isLeft = side === 'left';

  const ActiveLabel = (
    <View style={[jst.activeBox, dir !== '' && jst.activeBoxOn]}>
      {dir !== '' ? (
        <>
          <View style={jst.activeDot} />
          <Text style={jst.activeLabel}>{dir}</Text>
        </>
      ) : (
        <Text style={jst.activeIdle}>—</Text>
      )}
    </View>
  );

  const Core = (
    <View style={jst.coreWrapper} pointerEvents="none">
      <Text style={jst.hintTop}>{cfg.upLabel} ▲</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }} pointerEvents="none">
        <Text style={jst.hintSide}>{cfg.leftLabel} ◀</Text>
        <View style={[jst.base, dir !== '' && jst.baseActive]} pointerEvents="none">
          <View style={jst.crossV} />
          <View style={jst.crossH} />
          <Animated.View
            style={[jst.knob, dir !== '' && jst.knobActive, { transform: animXY.getTranslateTransform() }]}
            pointerEvents="none"
          />
        </View>
        <Text style={jst.hintSide}>▶ {cfg.rightLabel}</Text>
      </View>
      <Text style={jst.hintBottom}>▼ {cfg.downLabel}</Text>
    </View>
  );

  return (
    <View style={jst.container} pointerEvents="none">
      {isLeft ? <>{Core}{ActiveLabel}</> : <>{ActiveLabel}{Core}</>}
    </View>
  );
}

// Asosiy Dual Joystick komponenti
export default function DualJoystickZone({
  leftCfg,
  rightCfg,
  centerContent,
}: {
  leftCfg: JoyCfg;
  rightCfg: JoyCfg;
  centerContent: React.ReactNode;
}) {
  const leftAnim = useRef(new Animated.ValueXY()).current;
  const rightAnim = useRef(new Animated.ValueXY()).current;

  const [leftDir, setLeftDir] = useState('');
  const [rightDir, setRightDir] = useState('');

  const touchMap = useRef<Record<number, TouchData>>({});
  const lastL = useRef(0);
  const lastR = useRef(0);

  const resetSide = (side: 'left' | 'right') => {
    if (side === 'left') {
      Animated.spring(leftAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      setLeftDir('');
      if (lastL.current !== 0) {
        lastL.current = 0;
        leftCfg.sendFn(0);
      }
    } else {
      Animated.spring(rightAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      setRightDir('');
      if (lastR.current !== 0) {
        lastR.current = 0;
        rightCfg.sendFn(0);
      }
    }
  };

  const registerTouches = (touches: any[]) => {
    for (const t of touches) {
      if (touchMap.current[t.identifier] === undefined) {
        touchMap.current[t.identifier] = {
          startX: t.pageX,
          startY: t.pageY,
          side: t.pageX < SCREEN_W / 2 ? 'left' : 'right',
        };
      }
    }
  };

  const processTouch = (t: any) => {
    const data = touchMap.current[t.identifier];
    if (!data) return;

    const cfg = data.side === 'left' ? leftCfg : rightCfg;
    const dx = t.pageX - data.startX;
    const dy = t.pageY - data.startY;
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);

    let label = '', val = 0, x = 0, y = 0;

    if (ax > 5 || ay > 5) {
      if (ax >= ay) {
        label = dx > 0 ? cfg.rightLabel : cfg.leftLabel;
        val = dx > 0 ? cfg.rightVal : cfg.leftVal;
        x = Math.max(-JOY_LIMIT, Math.min(JOY_LIMIT, dx));
      } else {
        label = dy > 0 ? cfg.downLabel : cfg.upLabel;
        val = dy > 0 ? cfg.downVal : cfg.upVal;
        y = Math.max(-JOY_LIMIT, Math.min(JOY_LIMIT, dy));
      }
    }

    if (data.side === 'left') {
      leftAnim.setValue({ x, y });
      setLeftDir(label);
      if (val !== lastL.current) {
        lastL.current = val;
        leftCfg.sendFn(val);
      }
    } else {
      rightAnim.setValue({ x, y });
      setRightDir(label);
      if (val !== lastR.current) {
        lastR.current = val;
        rightCfg.sendFn(val);
      }
    }
  };

  const handlers = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onStartShouldSetResponderCapture: () => false,
    onMoveShouldSetResponderCapture: () => false,
    onResponderTerminationRequest: () => false,

    onResponderGrant: (e: any) => {
      registerTouches(e.nativeEvent.touches);
    },
    onResponderMove: (e: any) => {
      registerTouches(e.nativeEvent.touches);
      for (const t of e.nativeEvent.touches) processTouch(t);
    },
    onResponderRelease: (e: any) => {
      const activeIds = new Set(e.nativeEvent.touches.map((t: any) => t.identifier));
      for (const id in touchMap.current) {
        if (!activeIds.has(Number(id))) {
          resetSide(touchMap.current[id].side);
          delete touchMap.current[id];
        }
      }
    },
    onResponderTerminate: () => {
      for (const id in touchMap.current) delete touchMap.current[id];
      resetSide('left');
      resetSide('right');
    },
  };

  return (
    <View style={{ flex: 1, flexDirection: 'row' }} {...handlers}>
      <View style={[st.jCard, { zIndex: 10 }]} pointerEvents="none">
        <JoystickVisual animXY={leftAnim} dir={leftDir} cfg={leftCfg} side="left" />
      </View>

      {centerContent}

      <View style={[st.jCard, { zIndex: 10 }]} pointerEvents="none">
        <JoystickVisual animXY={rightAnim} dir={rightDir} cfg={rightCfg} side="right" />
      </View>
    </View>
  );
}

// Joystick stillari
const jst = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  coreWrapper: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  base: {
    width: 200, height: 200, borderRadius: 100,
    backgroundColor: '#08111F', borderWidth: 3, borderColor: '#1E4888',
    alignItems: 'center', justifyContent: 'center',
  },
  baseActive: { borderColor: '#08CB00', backgroundColor: '#0A1A2F' },
  knob: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: '#103090', borderWidth: 3, borderColor: '#3377FF',
    position: 'absolute',
  },
  knobActive: { backgroundColor: '#063822', borderColor: '#08CB00' },
  crossV: { position: 'absolute', width: 2, height: '90%', backgroundColor: '#1E408044' },
  crossH: { position: 'absolute', width: '90%', height: 2, backgroundColor: '#1E408044' },
  hintTop: { fontSize: 11, fontWeight: 'bold', color: '#88BBEE', marginBottom: 2 },
  hintBottom: { fontSize: 11, fontWeight: 'bold', color: '#88BBEE', marginTop: 2 },
  hintSide: { fontSize: 10, fontWeight: 'bold', color: '#88BBEE', width: 50, textAlign: 'center' },
  activeBox: {
    width: 70, height: 70, borderRadius: 10,
    backgroundColor: '#06101C', borderWidth: 1, borderColor: '#1A3A6A',
    alignItems: 'center', justifyContent: 'center', marginHorizontal: 5,
  },
  activeBoxOn: { borderColor: '#08CB00', backgroundColor: '#051510' },
  activeDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#08CB00' },
  activeLabel: { color: '#00FF88', fontSize: 11, fontWeight: 'bold', textAlign: 'center' },
  activeIdle: { color: '#2A4A70', fontSize: 18 },
});

const st = StyleSheet.create({
  jCard: { flex: 5 },
});
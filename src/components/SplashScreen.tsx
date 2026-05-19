import React, { useRef } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import Video from 'react-native-video';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const videoRef = useRef(null);

  const handleVideoEnd = () => {
    if (onFinish) {
      onFinish();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden={true} />
      <Video
        ref={videoRef}
        source={require('../../assets/splash_video.mp4')}
        style={styles.video}
        resizeMode="cover"
        repeat={false}
        onEnd={handleVideoEnd}
        playInBackground={false}
        playWhenInactive={false}
        ignoreSilentSwitch="ignore"
        volume={1.0}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  video: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
});

export default SplashScreen;
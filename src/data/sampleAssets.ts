export interface SampleTransitAsset {
  id: string;
  title: string;
  subtitle: string;
  kind: 'sign' | 'notice';
  imagePath: string;
  alt: string;
}

export const HERO_STATION_IMAGE = {
  path: '/src/assets/images/hero_station_concourse_1798303411200.jpg',
  alt: 'Bright modern metro and railway station concourse with overhead platform and exit signs and yellow tactile paving guiding a commuter using a white cane.',
};

export const SAMPLE_SIGN_ASSETS: readonly SampleTransitAsset[] = [
  {
    id: 'platform-3',
    title: 'Platform 3 Board',
    subtitle: 'Navy overhead sign with right arrow',
    kind: 'sign',
    imagePath: '/src/assets/images/sample_platform_sign_1798303410072.jpg',
    alt: 'Railway station overhead navy blue sign reading PLATFORM 3 with a white arrow pointing right.',
  },
  {
    id: 'exit-arrow',
    title: 'Exit Sign',
    subtitle: 'Backlit green exit sign with arrow',
    kind: 'sign',
    imagePath: '/src/assets/images/sample_exit_sign_1798303410130.jpg',
    alt: 'Green backlit metro station sign displaying EXIT with a white arrow pointing right.',
  },
  {
    id: 'warning-gap',
    title: 'Warning Board',
    subtitle: 'Yellow caution sign at platform edge',
    kind: 'sign',
    imagePath: '/src/assets/images/sample_warning_sign_1798303411723.jpg',
    alt: 'Bright yellow and black station warning sign with exclamation triangle reading WARNING MIND THE GAP.',
  },
];

export const SAMPLE_NOTICE_ASSET: SampleTransitAsset = {
  id: 'station-notice',
  title: 'Train 12723 Delay Notice',
  subtitle: 'Framed public information board',
  kind: 'notice',
  imagePath: '/src/assets/images/sample_station_notice_1798303408560.jpg',
  alt: 'Framed white station notice reading: Train 12723 Express scheduled for Platform 3 is delayed by 15 minutes. Passengers are requested to wait near Gate B. Revised departure 10:45 AM.',
};

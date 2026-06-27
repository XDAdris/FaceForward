import { NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Today: undefined;
  History: undefined;
  Trends: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Capture: undefined;
  Result: { checkInId: string; justCaptured?: boolean };
  Compare: { pairId?: string } | undefined;
};

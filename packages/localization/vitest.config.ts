import { baseTestConfig } from '@ordero/test-config';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(baseTestConfig, defineConfig({}));

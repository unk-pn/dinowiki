import type {
  Reporter,
  TestCase,
  TestResult,
  FullResult,
} from '@playwright/test/reporter';
export default class RequiredSuite implements Reporter {
  passed = 0;
  onTestEnd(_test: TestCase, result: TestResult) {
    if (result.status === 'passed') this.passed++;
  }
  async onEnd(result: FullResult) {
    if (result.status === 'passed' && !this.passed) {
      console.error('No browser scenarios executed');
      return { status: 'failed' as const };
    }
    return undefined;
  }
}

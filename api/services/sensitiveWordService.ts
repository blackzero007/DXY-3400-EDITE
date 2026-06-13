import { SENSITIVE_WORDS } from '../data/sensitiveWords.js';
import { PINYIN_VARIANT_MAP, HOMOPHONE_MAP } from '../data/pinyinVariants.js';

interface FilterResult {
  passed: boolean;
  matchedWords: string[];
  filteredMessage: string;
}

class SensitiveWordFilter {
  private sensitiveWords: Set<string>;
  private pinyinMap: Record<string, string[]>;
  private homophoneMap: Record<string, string[]>;
  private wordVariants: Map<string, Set<string>>;

  constructor() {
    this.sensitiveWords = new Set(SENSITIVE_WORDS);
    this.pinyinMap = PINYIN_VARIANT_MAP;
    this.homophoneMap = HOMOPHONE_MAP;
    this.wordVariants = new Map();
    this.buildVariantIndex();
  }

  private buildVariantIndex(): void {
    for (const word of this.sensitiveWords) {
      const variants = this.generateVariants(word);
      this.wordVariants.set(word, variants);
    }
  }

  private generateVariants(word: string): Set<string> {
    const variants = new Set<string>();
    variants.add(word);
    variants.add(word.toLowerCase());
    variants.add(word.toUpperCase());

    const chars = word.split('');
    const allVariantLists: string[][] = [];

    for (const char of chars) {
      const charVariants = new Set<string>();
      charVariants.add(char);
      charVariants.add(char.toLowerCase());
      charVariants.add(char.toUpperCase());

      if (this.pinyinMap[char]) {
        for (const pinyin of this.pinyinMap[char]) {
          charVariants.add(pinyin);
          charVariants.add(pinyin.toLowerCase());
          charVariants.add(pinyin.toUpperCase());
        }
      }

      if (this.homophoneMap[char]) {
        for (const homophone of this.homophoneMap[char]) {
          charVariants.add(homophone);
        }
      }

      allVariantLists.push(Array.from(charVariants));
    }

    const generateCombinations = (lists: string[][], index: number, current: string): void => {
      if (index === lists.length) {
        variants.add(current);
        return;
      }
      for (const variant of lists[index]) {
        generateCombinations(lists, index + 1, current + variant);
      }
    };

    if (chars.length <= 4) {
      generateCombinations(allVariantLists, 0, '');
    }

    const mixedVariant = this.generateMixedVariant(word);
    for (const v of mixedVariant) {
      variants.add(v);
    }

    return variants;
  }

  private generateMixedVariant(word: string): string[] {
    const results: string[] = [];
    const chars = word.split('');

    const mixed1 = chars.map((c, i) => {
      if (i % 2 === 0 && this.pinyinMap[c]) {
        return this.pinyinMap[c][0] || c;
      }
      return c;
    }).join('');
    results.push(mixed1);

    const mixed2 = chars.map((c, i) => {
      if (i % 2 === 1 && this.pinyinMap[c]) {
        return this.pinyinMap[c][0] || c;
      }
      return c;
    }).join('');
    results.push(mixed2);

    const homophoneMixed = chars.map((c, i) => {
      if (i % 2 === 0 && this.homophoneMap[c]) {
        return this.homophoneMap[c][0] || c;
      }
      return c;
    }).join('');
    results.push(homophoneMixed);

    return results;
  }

  addWord(word: string): void {
    this.sensitiveWords.add(word);
    const variants = this.generateVariants(word);
    this.wordVariants.set(word, variants);
  }

  removeWord(word: string): boolean {
    const existed = this.sensitiveWords.delete(word);
    if (existed) {
      this.wordVariants.delete(word);
    }
    return existed;
  }

  getWords(): string[] {
    return Array.from(this.sensitiveWords);
  }

  filter(message: string): FilterResult {
    const matchedWords: string[] = [];
    let filteredMessage = message;

    const normalizedMsg = this.normalizeMessage(message);

    for (const [originalWord, variants] of this.wordVariants) {
      for (const variant of variants) {
        if (variant.length < 2) continue;

        const lowerMsg = normalizedMsg.toLowerCase();
        const lowerVariant = variant.toLowerCase();

        if (lowerMsg.includes(lowerVariant)) {
          if (!matchedWords.includes(originalWord)) {
            matchedWords.push(originalWord);
          }
          break;
        }
      }
    }

    if (matchedWords.length > 0) {
      for (const word of matchedWords) {
        const variants = this.wordVariants.get(word);
        if (variants) {
          for (const variant of variants) {
            if (variant.length < 2) continue;
            const regex = new RegExp(this.escapeRegExp(variant), 'gi');
            filteredMessage = filteredMessage.replace(regex, '*'.repeat(variant.length));
          }
        }
      }
    }

    return {
      passed: matchedWords.length === 0,
      matchedWords,
      filteredMessage,
    };
  }

  private normalizeMessage(message: string): string {
    let result = message;

    result = result.replace(/[\s\u3000\u00a0]+/g, '');
    result = result.replace(/[，。！？、；：""''（）【】《》,.!?;:\'\"()\[\]<>]/g, '');
    result = result.replace(/[_\-~*#@$%^&+=|\\/]/g, '');

    return result;
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  checkExactMatch(message: string): string[] {
    const matched: string[] = [];
    for (const word of this.sensitiveWords) {
      if (message.includes(word)) {
        matched.push(word);
      }
    }
    return matched;
  }
}

export const sensitiveWordFilter = new SensitiveWordFilter();
export default sensitiveWordFilter;

import { useState } from 'react';
import { RANKS, type Rank } from '../../shared/deck';
import {
    isSameRules,
    MAX_DRAW_COUNT,
    MAX_STARTING_CARDS,
    RULES_PRESETS,
    type Rules,
} from '../../shared/games/mauMau/rules';
import { useTemporaryHighlight } from '../hooks/useTemporaryHighlight';
import styles from './RulesForm.module.css';

function getPresetName(rules: Rules): string {
    for (const [name, preset] of Object.entries(RULES_PRESETS)) {
        if (isSameRules(rules, preset)) {
            return name;
        }
    }
    return 'custom';
}

function numbersUpTo(max: number): number[] {
    const numbers = [];
    for (let n = 1; n <= max; n++) {
        numbers.push(n);
    }
    return numbers;
}

type Option = string | number;

type RuleSelectProps = {
    label: string;
    value: Option;
    options: readonly Option[];
    disabledOptions?: Option[];
    disabled: boolean;
    onChange: (value: string) => void;
};

function RuleSelect({
    label,
    value,
    options,
    disabledOptions = [],
    disabled,
    onChange,
}: RuleSelectProps) {
    const [prevValue, setPrevValue] = useState(value);
    const [highlightId, showHighlight] = useTemporaryHighlight(1000);

    if (value !== prevValue) {
        setPrevValue(value);
        showHighlight();
    }

    return (
        <label className={styles.rule}>
            {label}
            <select
                className={styles.select}
                data-changed={highlightId !== null}
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value)}
            >
                {options.map((option) => (
                    <option key={option} value={option} disabled={disabledOptions.includes(option)}>
                        {option}
                    </option>
                ))}
            </select>
        </label>
    );
}

type Props = {
    rules: Rules;
    disabled: boolean;
    onChange: (rules: Rules) => void;
};

export function RulesForm({ rules, disabled, onChange }: Props) {
    return (
        <div className={styles.rules}>
            <RuleSelect
                label="preset"
                value={getPresetName(rules)}
                options={[...Object.keys(RULES_PRESETS), 'custom']}
                disabledOptions={['custom']}
                disabled={disabled}
                onChange={(name) => onChange(RULES_PRESETS[name])}
            />
            <hr className={styles.divider} />
            <RuleSelect
                label="starting cards"
                value={rules.startingCards}
                options={numbersUpTo(MAX_STARTING_CARDS)}
                disabled={disabled}
                onChange={(value) => onChange({ ...rules, startingCards: Number(value) })}
            />
            <RuleSelect
                label="draw card"
                value={rules.drawRank}
                options={RANKS}
                disabledOptions={[rules.skipRank, rules.suitChangerRank]}
                disabled={disabled}
                onChange={(value) => onChange({ ...rules, drawRank: value as Rank })}
            />
            <RuleSelect
                label="cards to draw"
                value={rules.drawCount}
                options={numbersUpTo(MAX_DRAW_COUNT)}
                disabled={disabled}
                onChange={(value) => onChange({ ...rules, drawCount: Number(value) })}
            />
            <RuleSelect
                label="skip card"
                value={rules.skipRank}
                options={RANKS}
                disabledOptions={[rules.drawRank, rules.suitChangerRank]}
                disabled={disabled}
                onChange={(value) => onChange({ ...rules, skipRank: value as Rank })}
            />
            <RuleSelect
                label="suit changer card"
                value={rules.suitChangerRank}
                options={RANKS}
                disabledOptions={[rules.drawRank, rules.skipRank]}
                disabled={disabled}
                onChange={(value) => onChange({ ...rules, suitChangerRank: value as Rank })}
            />
        </div>
    );
}

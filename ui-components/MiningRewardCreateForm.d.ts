import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
export declare type EscapeHatchProps = {
    [elementHierarchy: string]: Record<string, unknown>;
} | null;
export declare type VariantValues = {
    [key: string]: string;
};
export declare type Variant = {
    variantValues: VariantValues;
    overrides: EscapeHatchProps;
};
export declare type ValidationResponse = {
    hasError: boolean;
    errorMessage?: string;
};
export declare type ValidationFunction<T> = (value: T, validationResponse: ValidationResponse) => ValidationResponse | Promise<ValidationResponse>;
export declare type MiningRewardCreateFormInputValues = {
    owner?: string;
    userId?: string;
    date?: string;
    baseReward?: number;
    boosterMultiplier?: number;
    bonusMultiplier?: number;
    finalReward?: number;
    stepsCount?: number;
    clicksCount?: number;
    circleOfTrustMembers?: number;
    bondsCount?: number;
    streakDays?: number;
    walletConnected?: boolean;
    calculatedAt?: string;
};
export declare type MiningRewardCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    date?: ValidationFunction<string>;
    baseReward?: ValidationFunction<number>;
    boosterMultiplier?: ValidationFunction<number>;
    bonusMultiplier?: ValidationFunction<number>;
    finalReward?: ValidationFunction<number>;
    stepsCount?: ValidationFunction<number>;
    clicksCount?: ValidationFunction<number>;
    circleOfTrustMembers?: ValidationFunction<number>;
    bondsCount?: ValidationFunction<number>;
    streakDays?: ValidationFunction<number>;
    walletConnected?: ValidationFunction<boolean>;
    calculatedAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type MiningRewardCreateFormOverridesProps = {
    MiningRewardCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    baseReward?: PrimitiveOverrideProps<TextFieldProps>;
    boosterMultiplier?: PrimitiveOverrideProps<TextFieldProps>;
    bonusMultiplier?: PrimitiveOverrideProps<TextFieldProps>;
    finalReward?: PrimitiveOverrideProps<TextFieldProps>;
    stepsCount?: PrimitiveOverrideProps<TextFieldProps>;
    clicksCount?: PrimitiveOverrideProps<TextFieldProps>;
    circleOfTrustMembers?: PrimitiveOverrideProps<TextFieldProps>;
    bondsCount?: PrimitiveOverrideProps<TextFieldProps>;
    streakDays?: PrimitiveOverrideProps<TextFieldProps>;
    walletConnected?: PrimitiveOverrideProps<SwitchFieldProps>;
    calculatedAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type MiningRewardCreateFormProps = React.PropsWithChildren<{
    overrides?: MiningRewardCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: MiningRewardCreateFormInputValues) => MiningRewardCreateFormInputValues;
    onSuccess?: (fields: MiningRewardCreateFormInputValues) => void;
    onError?: (fields: MiningRewardCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningRewardCreateFormInputValues) => MiningRewardCreateFormInputValues;
    onValidate?: MiningRewardCreateFormValidationValues;
} & React.CSSProperties>;
export default function MiningRewardCreateForm(props: MiningRewardCreateFormProps): React.ReactElement;

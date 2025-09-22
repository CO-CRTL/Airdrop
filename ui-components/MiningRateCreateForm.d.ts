import * as React from "react";
import { GridProps, TextAreaFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type MiningRateCreateFormInputValues = {
    owner?: string;
    userId?: string;
    baseRates?: string;
    boosters?: string;
    bonuses?: string;
    totalRate?: number;
    lastCalculated?: string;
};
export declare type MiningRateCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    baseRates?: ValidationFunction<string>;
    boosters?: ValidationFunction<string>;
    bonuses?: ValidationFunction<string>;
    totalRate?: ValidationFunction<number>;
    lastCalculated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type MiningRateCreateFormOverridesProps = {
    MiningRateCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    baseRates?: PrimitiveOverrideProps<TextAreaFieldProps>;
    boosters?: PrimitiveOverrideProps<TextAreaFieldProps>;
    bonuses?: PrimitiveOverrideProps<TextAreaFieldProps>;
    totalRate?: PrimitiveOverrideProps<TextFieldProps>;
    lastCalculated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type MiningRateCreateFormProps = React.PropsWithChildren<{
    overrides?: MiningRateCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: MiningRateCreateFormInputValues) => MiningRateCreateFormInputValues;
    onSuccess?: (fields: MiningRateCreateFormInputValues) => void;
    onError?: (fields: MiningRateCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningRateCreateFormInputValues) => MiningRateCreateFormInputValues;
    onValidate?: MiningRateCreateFormValidationValues;
} & React.CSSProperties>;
export default function MiningRateCreateForm(props: MiningRateCreateFormProps): React.ReactElement;

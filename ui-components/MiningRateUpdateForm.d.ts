import * as React from "react";
import { GridProps, TextAreaFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { MiningRate } from "./graphql/types";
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
export declare type MiningRateUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    baseRates?: string;
    boosters?: string;
    bonuses?: string;
    totalRate?: number;
    lastCalculated?: string;
};
export declare type MiningRateUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    baseRates?: ValidationFunction<string>;
    boosters?: ValidationFunction<string>;
    bonuses?: ValidationFunction<string>;
    totalRate?: ValidationFunction<number>;
    lastCalculated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type MiningRateUpdateFormOverridesProps = {
    MiningRateUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    baseRates?: PrimitiveOverrideProps<TextAreaFieldProps>;
    boosters?: PrimitiveOverrideProps<TextAreaFieldProps>;
    bonuses?: PrimitiveOverrideProps<TextAreaFieldProps>;
    totalRate?: PrimitiveOverrideProps<TextFieldProps>;
    lastCalculated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type MiningRateUpdateFormProps = React.PropsWithChildren<{
    overrides?: MiningRateUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    miningRate?: MiningRate;
    onSubmit?: (fields: MiningRateUpdateFormInputValues) => MiningRateUpdateFormInputValues;
    onSuccess?: (fields: MiningRateUpdateFormInputValues) => void;
    onError?: (fields: MiningRateUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningRateUpdateFormInputValues) => MiningRateUpdateFormInputValues;
    onValidate?: MiningRateUpdateFormValidationValues;
} & React.CSSProperties>;
export default function MiningRateUpdateForm(props: MiningRateUpdateFormProps): React.ReactElement;

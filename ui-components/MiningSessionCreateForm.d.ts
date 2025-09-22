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
export declare type MiningSessionCreateFormInputValues = {
    owner?: string;
    userId?: string;
    startTime?: string;
    endTime?: string;
    clicks?: number;
    steps?: number;
    coEarned?: number;
    isActive?: boolean;
};
export declare type MiningSessionCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    startTime?: ValidationFunction<string>;
    endTime?: ValidationFunction<string>;
    clicks?: ValidationFunction<number>;
    steps?: ValidationFunction<number>;
    coEarned?: ValidationFunction<number>;
    isActive?: ValidationFunction<boolean>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type MiningSessionCreateFormOverridesProps = {
    MiningSessionCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    startTime?: PrimitiveOverrideProps<TextFieldProps>;
    endTime?: PrimitiveOverrideProps<TextFieldProps>;
    clicks?: PrimitiveOverrideProps<TextFieldProps>;
    steps?: PrimitiveOverrideProps<TextFieldProps>;
    coEarned?: PrimitiveOverrideProps<TextFieldProps>;
    isActive?: PrimitiveOverrideProps<SwitchFieldProps>;
} & EscapeHatchProps;
export declare type MiningSessionCreateFormProps = React.PropsWithChildren<{
    overrides?: MiningSessionCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: MiningSessionCreateFormInputValues) => MiningSessionCreateFormInputValues;
    onSuccess?: (fields: MiningSessionCreateFormInputValues) => void;
    onError?: (fields: MiningSessionCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningSessionCreateFormInputValues) => MiningSessionCreateFormInputValues;
    onValidate?: MiningSessionCreateFormValidationValues;
} & React.CSSProperties>;
export default function MiningSessionCreateForm(props: MiningSessionCreateFormProps): React.ReactElement;

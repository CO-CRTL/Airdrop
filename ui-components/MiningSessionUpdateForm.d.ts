import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { MiningSession } from "./graphql/types";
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
export declare type MiningSessionUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    startTime?: string;
    endTime?: string;
    clicks?: number;
    steps?: number;
    coEarned?: number;
    isActive?: boolean;
};
export declare type MiningSessionUpdateFormValidationValues = {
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
export declare type MiningSessionUpdateFormOverridesProps = {
    MiningSessionUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    startTime?: PrimitiveOverrideProps<TextFieldProps>;
    endTime?: PrimitiveOverrideProps<TextFieldProps>;
    clicks?: PrimitiveOverrideProps<TextFieldProps>;
    steps?: PrimitiveOverrideProps<TextFieldProps>;
    coEarned?: PrimitiveOverrideProps<TextFieldProps>;
    isActive?: PrimitiveOverrideProps<SwitchFieldProps>;
} & EscapeHatchProps;
export declare type MiningSessionUpdateFormProps = React.PropsWithChildren<{
    overrides?: MiningSessionUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    miningSession?: MiningSession;
    onSubmit?: (fields: MiningSessionUpdateFormInputValues) => MiningSessionUpdateFormInputValues;
    onSuccess?: (fields: MiningSessionUpdateFormInputValues) => void;
    onError?: (fields: MiningSessionUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningSessionUpdateFormInputValues) => MiningSessionUpdateFormInputValues;
    onValidate?: MiningSessionUpdateFormValidationValues;
} & React.CSSProperties>;
export default function MiningSessionUpdateForm(props: MiningSessionUpdateFormProps): React.ReactElement;

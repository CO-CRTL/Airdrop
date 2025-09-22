import * as React from "react";
import { GridProps, SelectFieldProps, TextAreaFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { ClickData } from "./graphql/types";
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
export declare type ClickDataUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    type?: string;
    timestamp?: string;
    metadata?: string;
};
export declare type ClickDataUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    type?: ValidationFunction<string>;
    timestamp?: ValidationFunction<string>;
    metadata?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ClickDataUpdateFormOverridesProps = {
    ClickDataUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    type?: PrimitiveOverrideProps<SelectFieldProps>;
    timestamp?: PrimitiveOverrideProps<TextFieldProps>;
    metadata?: PrimitiveOverrideProps<TextAreaFieldProps>;
} & EscapeHatchProps;
export declare type ClickDataUpdateFormProps = React.PropsWithChildren<{
    overrides?: ClickDataUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    clickData?: ClickData;
    onSubmit?: (fields: ClickDataUpdateFormInputValues) => ClickDataUpdateFormInputValues;
    onSuccess?: (fields: ClickDataUpdateFormInputValues) => void;
    onError?: (fields: ClickDataUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ClickDataUpdateFormInputValues) => ClickDataUpdateFormInputValues;
    onValidate?: ClickDataUpdateFormValidationValues;
} & React.CSSProperties>;
export default function ClickDataUpdateForm(props: ClickDataUpdateFormProps): React.ReactElement;

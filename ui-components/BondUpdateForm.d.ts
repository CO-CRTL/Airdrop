import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { Bond } from "./graphql/types";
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
export declare type BondUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    bondedUserId?: string;
    bondedUserName?: string;
    isOnline?: boolean;
    createdAt?: string;
};
export declare type BondUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    bondedUserId?: ValidationFunction<string>;
    bondedUserName?: ValidationFunction<string>;
    isOnline?: ValidationFunction<boolean>;
    createdAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type BondUpdateFormOverridesProps = {
    BondUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    bondedUserId?: PrimitiveOverrideProps<TextFieldProps>;
    bondedUserName?: PrimitiveOverrideProps<TextFieldProps>;
    isOnline?: PrimitiveOverrideProps<SwitchFieldProps>;
    createdAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type BondUpdateFormProps = React.PropsWithChildren<{
    overrides?: BondUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    bond?: Bond;
    onSubmit?: (fields: BondUpdateFormInputValues) => BondUpdateFormInputValues;
    onSuccess?: (fields: BondUpdateFormInputValues) => void;
    onError?: (fields: BondUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: BondUpdateFormInputValues) => BondUpdateFormInputValues;
    onValidate?: BondUpdateFormValidationValues;
} & React.CSSProperties>;
export default function BondUpdateForm(props: BondUpdateFormProps): React.ReactElement;
